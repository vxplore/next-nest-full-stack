import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

import type { ListProgramsQueryDto } from "./dto/list-programs-query.dto";
import type { CreateProgramDto } from "./dto/create-program.dto";
import type { CreateProgramCategoryDto } from "./dto/create-program-category.dto";
import {
  CreatedByUserType,
  Status,
} from "../../../../prisma/generated/prisma/enums";

@Injectable()
export class ProgramService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories() {
    return this.prisma.program_category.findMany({
      where: { status: Status.ACTIVE },
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: { uid: true, code: true, name: true, status: true },
    });
  }

  async createCategory(dto: CreateProgramCategoryDto, admin: { uid: string }) {
    const existing = await this.prisma.program_category.findFirst({
      where: { OR: [{ code: dto.code }, { name: dto.name }] },
      select: { code: true, name: true },
    });
    if (existing) {
      throw new ConflictException(
        existing.code === dto.code
          ? "A program category with this code already exists"
          : "A program category with this name already exists",
      );
    }

    try {
      return await this.prisma.program_category.create({
        data: {
          code: dto.code,
          name: dto.name,
          status: dto.status,
          created_by: admin.uid,
          created_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
        select: {
          uid: true,
          code: true,
          name: true,
          status: true,
          created_at: true,
          updated_at: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const target = error.meta?.target;
        throw new ConflictException(
          Array.isArray(target) && target.includes("name")
            ? "A program category with this name already exists"
            : "A program category with this code already exists",
        );
      }
      throw error;
    }
  }

  async createProgram(dto: CreateProgramDto, admin: { uid: string }) {
    const category = await this.prisma.program_category.findFirst({
      where: { uid: dto.programCategoryUid, status: Status.ACTIVE },
      select: { uid: true },
    });
    if (!category) {
      throw new NotFoundException("Active program category not found");
    }

    return this.prisma.$transaction(async (transaction) => {
      const program = await transaction.program.create({
        data: {
          owner_type: "PLATFORM",
          program_category_uid: category.uid,
          name: dto.name,
          status: "DRAFT",
          created_by: admin.uid,
          created_by_user_type: CreatedByUserType.SUPER_ADMIN,
          versions: {
            create: {
              version_no: 1,
              status: "DRAFT",
              created_by: admin.uid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
          },
        },
        select: {
          uid: true,
          name: true,
          status: true,
          program_category: { select: { uid: true, name: true } },
          versions: {
            select: { uid: true, version_no: true, status: true },
          },
        },
      });

      return {
        uid: program.uid,
        name: program.name,
        category: program.program_category,
        status: program.status,
        version: program.versions[0],
      };
    });
  }

  async listPrograms(query: ListProgramsQueryDto) {
    const where = {
      owner_type: "PLATFORM" as const,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              {
                name: { contains: query.search, mode: "insensitive" as const },
              },
              {
                program_category: {
                  name: {
                    contains: query.search,
                    mode: "insensitive" as const,
                  },
                },
              },
              {
                program_category: {
                  code: {
                    contains: query.search,
                    mode: "insensitive" as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const programs = await this.prisma.program.findMany({
      where,
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: {
        id: true,
        uid: true,
        central_account_uid: true,
        organization_uid: true,
        owner_type: true,
        program_category_uid: true,
        name: true,
        status: true,
        created_by: true,
        created_by_user_type: true,
        updated_by: true,
        updated_by_user_type: true,
        created_at: true,
        updated_at: true,
        program_category: { select: { uid: true, code: true, name: true } },
        versions: {
          orderBy: { version_no: "desc" },
          take: 1,
          select: { version_no: true, status: true },
        },
        _count: {
          select: {
            versions: {
              where: {
                status: "PUBLISHED",
                center_programs: { some: { status: "ACTIVE" } },
              },
            },
          },
        },
      },
    });

    return {
      items: programs.map((program) => ({
        id: program.id,
        uid: program.uid,
        centralAccountUid: program.central_account_uid,
        organizationUid: program.organization_uid,
        ownerType: program.owner_type,
        categoryUid: program.program_category_uid,
        categoryCode: program.program_category.code,
        name: program.name,
        status: program.status,
        createdBy: program.created_by,
        createdByUserType: program.created_by_user_type,
        updatedBy: program.updated_by,
        updatedByUserType: program.updated_by_user_type,
        createdAt: program.created_at,
        updatedAt: program.updated_at,
        category: program.program_category.name,
        latestVersion: program.versions[0]?.version_no ?? null,
        latestVersionStatus: program.versions[0]?.status ?? null,
        activeCenters: program._count.versions,
      })),
      total: programs.length,
    };
  }
}
