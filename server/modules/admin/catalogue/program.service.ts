import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import { createUid, withUidRetry } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";

import type { ListProgramsQueryDto } from "./dto/list-programs-query.dto";
import type { CreateProgramDto } from "./dto/create-program.dto";
import type { CreateProgramCategoryDto } from "./dto/create-program-category.dto";
import type { UpdateProgramCategoryDto } from "./dto/update-program-category.dto";
import type { UpdateProgramDto } from "./dto/update-program.dto";
import type { UpdateProgramStatusDto } from "./dto/update-program-status.dto";
import {
  CreatedByUserType,
  ProgramStatus,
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

  async listAllCategories() {
    const categories = await this.prisma.program_category.findMany({
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: {
        id: true,
        uid: true,
        code: true,
        name: true,
        status: true,
        created_at: true,
        updated_at: true,
        created_by: true,
        created_by_user_type: true,
        updated_by: true,
        updated_by_user_type: true,
        _count: { select: { programs: true } },
      },
    });

    return categories.map((category) => ({
      id: category.id,
      uid: category.uid,
      code: category.code,
      name: category.name,
      status: category.status,
      createdAt: category.created_at,
      updatedAt: category.updated_at,
      createdBy: category.created_by,
      createdByUserType: category.created_by_user_type,
      updatedBy: category.updated_by,
      updatedByUserType: category.updated_by_user_type,
      programCount: category._count.programs,
    }));
  }

  async updateCategory(
    uid: string,
    dto: UpdateProgramCategoryDto,
    admin: { uid: string },
  ) {
    const category = await this.prisma.program_category.findUnique({
      where: { uid },
      select: { uid: true },
    });
    if (!category) throw new NotFoundException("Program category not found");

    try {
      return await this.prisma.program_category.update({
        where: { uid },
        data: {
          ...(dto.code !== undefined ? { code: dto.code } : {}),
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          updated_by: admin.uid,
          updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
        select: {
          id: true,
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

  async deleteCategory(uid: string, admin: { uid: string }) {
    const category = await this.prisma.program_category.findUnique({
      where: { uid },
      select: { uid: true, status: true },
    });
    if (!category) throw new NotFoundException("Program category not found");

    const updated = await this.prisma.program_category.update({
      where: { uid },
      data: {
        status: Status.INACTIVE,
        updated_by: admin.uid,
        updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
      },
      select: { uid: true, name: true, status: true },
    });

    return { ...updated, deleted: true };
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
      return await withUidRetry(() =>
        this.prisma.program_category.create({
          data: {
            uid: createUid(),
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
        }),
      );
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

    const status = dto.status ?? ProgramStatus.ACTIVE;

    return withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const programUid = createUid();
        const versionUid = createUid();

        const program = await transaction.program.create({
          data: {
            uid: programUid,
            owner_type: "PLATFORM",
            program_category_uid: category.uid,
            name: dto.name,
            status,
            created_by: admin.uid,
            created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            versions: {
              create: {
                uid: versionUid,
                version_no: 1,
                status: status === ProgramStatus.DRAFT ? "DRAFT" : "PUBLISHED",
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
      }),
    );
  }

  async updateProgram(
    uid: string,
    dto: UpdateProgramDto,
    admin: { uid: string },
  ) {
    if (
      dto.name === undefined &&
      dto.programCategoryUid === undefined &&
      dto.status === undefined
    ) {
      throw new BadRequestException("At least one field must be provided");
    }

    const existing = await this.prisma.program.findFirst({
      where: { uid, owner_type: "PLATFORM" },
      select: { uid: true },
    });
    if (!existing) {
      throw new NotFoundException("Program not found");
    }

    if (dto.programCategoryUid !== undefined) {
      const category = await this.prisma.program_category.findFirst({
        where: { uid: dto.programCategoryUid, status: Status.ACTIVE },
        select: { uid: true },
      });
      if (!category) {
        throw new NotFoundException("Active program category not found");
      }
    }

    const updated = await this.prisma.program.update({
      where: { uid },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.programCategoryUid !== undefined
          ? { program_category_uid: dto.programCategoryUid }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        updated_by: admin.uid,
        updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
      },
      select: {
        uid: true,
        name: true,
        status: true,
        updated_at: true,
        program_category: { select: { uid: true, code: true, name: true } },
      },
    });

    return {
      uid: updated.uid,
      name: updated.name,
      category: updated.program_category,
      status: updated.status,
      updatedAt: updated.updated_at,
    };
  }

  async updateProgramStatus(
    uid: string,
    dto: UpdateProgramStatusDto,
    admin: { uid: string },
  ) {
    const existing = await this.prisma.program.findFirst({
      where: { uid, owner_type: "PLATFORM" },
      select: { uid: true },
    });
    if (!existing) {
      throw new NotFoundException("Program not found");
    }

    const updated = await this.prisma.program.update({
      where: { uid },
      data: {
        status: dto.status,
        updated_by: admin.uid,
        updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
      },
      select: {
        uid: true,
        name: true,
        status: true,
        updated_at: true,
      },
    });

    return {
      uid: updated.uid,
      name: updated.name,
      status: updated.status,
      updatedAt: updated.updated_at,
    };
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
