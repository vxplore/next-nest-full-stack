import { Injectable } from "@nestjs/common";
import { Prisma, Status } from "../../../../prisma/generated/prisma/client";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import {
  OrganizationListQueryDto,
  OrganizationOptionsQueryDto,
} from "./dto/organization.dto";

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: OrganizationListQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();
    const centralAccountUid = query.central_account_uid?.trim();

    const where: Prisma.organizationWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(centralAccountUid ? { central_account_uid: centralAccountUid } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
              {
                central_account_uid: { contains: search, mode: "insensitive" },
              },
            ],
          }
        : {}),
    };

    const [items, total, organizations, active, pending, accountGroups] =
      await Promise.all([
        this.prisma.organization.findMany({
          where,
          orderBy: [{ name: "asc" }, { uid: "asc" }],
          skip,
          take: limit,
        }),
        this.prisma.organization.count({ where }),
        this.prisma.organization.count(),
        this.prisma.organization.count({ where: { status: Status.ACTIVE } }),
        this.prisma.organization.count({ where: { status: Status.PENDING } }),
        this.prisma.organization.groupBy({ by: ["central_account_uid"] }),
      ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
      summary: {
        organizations,
        active,
        pending,
        centralAccounts: accountGroups.length,
      },
    };
  }

  async listOptions(query: OrganizationOptionsQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.organizationWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { uid: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        select: { uid: true, name: true },
        orderBy: [{ name: "asc" }, { uid: "asc" }],
        skip,
        take: limit,
      }),
      this.prisma.organization.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}
