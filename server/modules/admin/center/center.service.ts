import { Injectable } from "@nestjs/common";
import { Prisma, Status } from "../../../../prisma/generated/prisma/client";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { CenterListQueryDto } from "./dto/center.dto";

@Injectable()
export class CenterService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: CenterListQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.centerWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { address: { contains: search, mode: "insensitive" } },
              {
                central_account_uid: { contains: search, mode: "insensitive" },
              },
              {
                central_account: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
              { organization_uid: { contains: search, mode: "insensitive" } },
              {
                organization: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total, centers, active, pending, accountGroups] =
      await Promise.all([
        this.prisma.center.findMany({
          where,
          include: {
            central_account: {
              select: {
                uid: true,
                owner_user_uid: true,
                name: true,
                status: true,
              },
            },
            organization: {
              select: {
                uid: true,
                name: true,
              },
            },
          },
          orderBy: [{ name: "asc" }, { uid: "asc" }],
          skip,
          take: limit,
        }),
        this.prisma.center.count({ where }),
        this.prisma.center.count(),
        this.prisma.center.count({ where: { status: Status.ACTIVE } }),
        this.prisma.center.count({ where: { status: Status.PENDING } }),
        this.prisma.center.groupBy({ by: ["central_account_uid"] }),
      ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
      summary: {
        centers,
        active,
        pending,
        centralAccounts: accountGroups.length,
      },
    };
  }
}
