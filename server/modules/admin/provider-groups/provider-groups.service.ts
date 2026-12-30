import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import {
  CreatedByUserType,
  Status,
} from "../../../../prisma/generated/prisma/enums";
import { createUid, withUidRetry } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";
import type {
  CreateProviderGroupDto,
  ListProviderGroupsQueryDto,
  UpdateProviderGroupDto,
} from "./dtos/provider-groups.dto";

@Injectable()
export class ProviderGroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListProviderGroupsQueryDto) {
    const search = query.search?.trim() ?? "";
    const where: Prisma.provider_groupWhereInput = {
      ...(query.status === "ALL" ? {} : { status: query.status as Status }),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [rows, total, allCount, activeCount, inactiveCount] =
      await Promise.all([
        this.prisma.provider_group.findMany({
          where,
          orderBy: [{ created_at: "desc" }, { uid: "asc" }],
          skip,
          take: query.limit,
        }),
        this.prisma.provider_group.count({ where }),
        this.prisma.provider_group.count(),
        this.prisma.provider_group.count({ where: { status: Status.ACTIVE } }),
        this.prisma.provider_group.count({
          where: { status: Status.INACTIVE },
        }),
      ]);

    return {
      data: rows.map((row) => ({
        uid: row.uid,
        name: row.name,
        status: row.status,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
      counts: {
        all: allCount,
        active: activeCount,
        inactive: inactiveCount,
      },
    };
  }

  async getByUid(uid: string) {
    const row = await this.prisma.provider_group.findUnique({
      where: { uid },
    });
    if (!row) {
      throw new NotFoundException("Provider group not found.");
    }
    return {
      uid: row.uid,
      name: row.name,
      status: row.status,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }

  async create(dto: CreateProviderGroupDto, adminUid: string) {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException("Group name is required.");
    }

    const existing = await this.prisma.provider_group.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { uid: true },
    });
    if (existing) {
      throw new BadRequestException(
        "A provider group with this name already exists.",
      );
    }

    const created = await withUidRetry(() =>
      this.prisma.provider_group.create({
        data: {
          uid: createUid(),
          name,
          status: dto.status ?? Status.ACTIVE,
          created_by: adminUid,
          created_by_user_type: CreatedByUserType.PLATFORM_ADMIN,
        },
      }),
    );

    return {
      uid: created.uid,
      name: created.name,
      status: created.status,
      createdAt: created.created_at.toISOString(),
      updatedAt: created.updated_at.toISOString(),
    };
  }

  async update(uid: string, dto: UpdateProviderGroupDto, adminUid: string) {
    const existing = await this.prisma.provider_group.findUnique({
      where: { uid },
    });
    if (!existing) {
      throw new NotFoundException("Provider group not found.");
    }

    const name = dto.name?.trim();
    if (name !== undefined && !name) {
      throw new BadRequestException("Group name cannot be empty.");
    }
    if (name) {
      const duplicate = await this.prisma.provider_group.findFirst({
        where: {
          name: { equals: name, mode: "insensitive" },
          uid: { not: uid },
        },
        select: { uid: true },
      });
      if (duplicate) {
        throw new BadRequestException(
          "A provider group with this name already exists.",
        );
      }
    }

    const updated = await this.prisma.provider_group.update({
      where: { uid },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        updated_by: adminUid,
        updated_by_user_type: CreatedByUserType.PLATFORM_ADMIN,
      },
    });

    return {
      uid: updated.uid,
      name: updated.name,
      status: updated.status,
      createdAt: updated.created_at.toISOString(),
      updatedAt: updated.updated_at.toISOString(),
    };
  }

  async remove(uid: string) {
    const existing = await this.prisma.provider_group.findUnique({
      where: { uid },
      select: { uid: true },
    });
    if (!existing) {
      throw new NotFoundException("Provider group not found.");
    }

    await this.prisma.provider_group.delete({ where: { uid } });
    return { uid };
  }
}
