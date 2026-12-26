import { Injectable } from "@nestjs/common";
import { Prisma, Status } from "../../../../prisma/generated/prisma/client";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import {
  OrganizationUserAccessListQueryDto,
  OrganizationUserListQueryDto,
} from "./dto/organizationUser.dto";

@Injectable()
export class OrganizationUserService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    query: OrganizationUserListQueryDto = {},
    organizationUid?: string,
  ) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();
    const centralAccountUid = query.central_account_uid?.trim();
    const selectedOrganizationUid = organizationUid?.trim();
    const filters: Prisma.organization_userWhereInput[] = [];

    if (selectedOrganizationUid) {
      filters.push({
        center_accesses: {
          some: { organization_uid: selectedOrganizationUid },
        },
      });
    }

    if (search) {
      filters.push({
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { uid: { contains: search, mode: "insensitive" } },
          {
            central_account_uid: { contains: search, mode: "insensitive" },
          },
        ],
      });
    }

    const where: Prisma.organization_userWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(centralAccountUid ? { central_account_uid: centralAccountUid } : {}),
      ...(filters.length > 0 ? { AND: filters } : {}),
    };

    const [items, total, users, active, pending, accountGroups] =
      await Promise.all([
        this.prisma.organization_user.findMany({
          where,
          select: {
            id: true,
            uid: true,
            central_account_uid: true,
            name: true,
            type: true,
            email: true,
            status: true,
            deleted_at: true,
            last_login_at: true,
            created_by: true,
            created_by_user_type: true,
            created_at: true,
            updated_at: true,
          },
          orderBy: [{ name: "asc" }, { uid: "asc" }],
          skip,
          take: limit,
        }),
        this.prisma.organization_user.count({ where }),
        this.prisma.organization_user.count(),
        this.prisma.organization_user.count({
          where: { status: Status.ACTIVE },
        }),
        this.prisma.organization_user.count({
          where: { status: Status.PENDING },
        }),
        this.prisma.organization_user.groupBy({ by: ["central_account_uid"] }),
      ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
      summary: {
        users,
        active,
        pending,
        centralAccounts: accountGroups.length,
      },
    };
  }

  async listAccesses(
    query: OrganizationUserAccessListQueryDto = {},
    organizationUid?: string,
  ) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();
    const selectedOrganizationUid = organizationUid?.trim();
    const centerUid = query.center_uid?.trim();
    const filters: Prisma.organization_user_accessWhereInput[] = [];

    if (search) {
      filters.push({
        OR: [
          { uid: { contains: search, mode: "insensitive" } },
          { user_uid: { contains: search, mode: "insensitive" } },
          { center_uid: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
          { center: { name: { contains: search, mode: "insensitive" } } },
          { center: { code: { contains: search, mode: "insensitive" } } },
        ],
      });
    }

    const where: Prisma.organization_user_accessWhereInput = {
      ...(selectedOrganizationUid
        ? { organization_uid: selectedOrganizationUid }
        : {}),
      ...(centerUid ? { center_uid: centerUid } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(filters.length > 0 ? { AND: filters } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.organization_user_access.findMany({
        where,
        select: {
          id: true,
          uid: true,
          user_uid: true,
          center_uid: true,
          organization_uid: true,
          central_account_uid: true,
          role: true,
          status: true,
          valid_from: true,
          valid_to: true,
          created_at: true,
          updated_at: true,
          user: {
            select: {
              uid: true,
              name: true,
              email: true,
              type: true,
            },
          },
          center: {
            select: {
              uid: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: [{ created_at: "desc" }, { uid: "asc" }],
        skip,
        take: limit,
      }),
      this.prisma.organization_user_access.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}
