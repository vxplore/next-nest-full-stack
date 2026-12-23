import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

import type { ListProgramsQueryDto } from "./dto/list-programs-query.dto";

@Injectable()
export class ProgramService {
  constructor(private readonly prisma: PrismaService) {}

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
