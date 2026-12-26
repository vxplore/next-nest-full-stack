import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, Status } from "../../../../prisma/generated/prisma/client";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { CentralAccountListQueryDto } from "./dto/centralAccount.dto";

const ALLOWED_STATUS_TRANSITIONS: Partial<Record<Status, Status[]>> = {
  [Status.PENDING]: [Status.ACTIVE, Status.INACTIVE],
  [Status.ACTIVE]: [Status.INACTIVE],
  [Status.INACTIVE]: [Status.ACTIVE],
};

@Injectable()
export class CentralAccountService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: CentralAccountListQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.central_accountWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
              {
                owner_user: {
                  is: { name: { contains: search, mode: "insensitive" } },
                },
              },
              {
                owner_user: {
                  is: { email: { contains: search, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total, accounts, active, organizations, users] =
      await Promise.all([
        this.prisma.central_account.findMany({
          where,
          include: {
            owner_user: {
              select: { uid: true, name: true, email: true },
            },
            _count: {
              select: {
                organizations: true,
                centers: true,
                users: true,
              },
            },
          },
          orderBy: [{ name: "asc" }, { uid: "asc" }],
          skip,
          take: limit,
        }),
        this.prisma.central_account.count({ where }),
        this.prisma.central_account.count(),
        this.prisma.central_account.count({ where: { status: Status.ACTIVE } }),
        this.prisma.organization.count(),
        this.prisma.organization_user.count(),
      ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
      summary: {
        accounts,
        active,
        organizations,
        users,
      },
    };
  }

  async updateStatus(uid: string, nextStatus: Status) {
    const existing = await this.prisma.central_account.findUnique({
      where: { uid },
      select: { uid: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException("Central account not found");
    }

    const allowedTargets = ALLOWED_STATUS_TRANSITIONS[existing.status] ?? [];
    if (!allowedTargets.includes(nextStatus)) {
      throw new BadRequestException(
        `Cannot change central account status from ${existing.status} to ${nextStatus}`,
      );
    }

    return this.prisma.central_account.update({
      where: { uid },
      data: { status: nextStatus },
      include: {
        owner_user: {
          select: { uid: true, name: true, email: true },
        },
        _count: {
          select: {
            organizations: true,
            centers: true,
            users: true,
          },
        },
      },
    });
  }
}
