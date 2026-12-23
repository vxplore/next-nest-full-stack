import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

import type { ListProgramsQueryDto } from "./dto/list-programs-query.dto";
import type { CreateProgramDto } from "./dto/create-program.dto";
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
        uid: true,
        name: true,
        status: true,
        program_category: { select: { name: true } },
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
        uid: program.uid,
        name: program.name,
        category: program.program_category.name,
        status: program.status,
        latestVersion: program.versions[0]?.version_no ?? null,
        latestVersionStatus: program.versions[0]?.status ?? null,
        activeCenters: program._count.versions,
      })),
      total: programs.length,
    };
  }
}
