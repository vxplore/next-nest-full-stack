import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  Prisma,
  type master_qualification,
  type master_specialty,
} from "../../../../prisma/generated/prisma/client";
import {
  CreatedByUserType,
  Status,
} from "../../../../prisma/generated/prisma/enums";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateMasterQualificationDto,
  CreateMasterSpecialtyDto,
  ListMasterDataQueryDto,
  UpdateMasterQualificationDto,
  UpdateMasterSpecialtyDto,
} from "./dto/master-data.dto";

type SuperAdminActor = { uid: string };
type MasterDataScope = {
  centralAccountUid: string | null;
  organizationUid: string | null;
  centerUid: string | null;
};

type QualificationRecord = master_qualification;
type SpecialtyRecord = master_specialty;

@Injectable()
export class MasterDataService {
  constructor(private readonly prisma: PrismaService) {}

  async listQualifications(query: ListMasterDataQueryDto) {
    const { page, limit, skip } = getPagination(query);
    const where = this.qualificationWhere(query);
    const [records, total] = await Promise.all([
      this.prisma.master_qualification.findMany({
        where,
        orderBy: [{ name: "asc" }, { uid: "asc" }],
        skip,
        take: limit,
      }),
      this.prisma.master_qualification.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toQualificationDto(record)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getQualification(uid: string) {
    const record = await this.prisma.master_qualification.findUnique({
      where: { uid },
    });
    if (!record) throw new NotFoundException("Qualification not found");
    return this.toQualificationDto(record);
  }

  async createQualification(
    dto: CreateMasterQualificationDto,
    admin: SuperAdminActor,
  ) {
    const scope = this.scopeFromDto(dto);
    await this.validateScope(scope);
    await this.ensureUniqueQualification(scope, dto.name, dto.abbreviation);

    try {
      const record = await this.prisma.master_qualification.create({
        data: {
          ...(dto.uid ? { uid: dto.uid } : {}),
          central_account_uid: scope.centralAccountUid,
          organization_uid: scope.organizationUid,
          center_uid: scope.centerUid,
          name: dto.name,
          abbreviation: dto.abbreviation,
          status: dto.status ?? Status.ACTIVE,
          created_by: admin.uid,
          created_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
      });
      return this.toQualificationDto(record);
    } catch (error) {
      this.handleWriteError(error, "Qualification");
    }
  }

  async updateQualification(
    uid: string,
    dto: UpdateMasterQualificationDto,
    admin: SuperAdminActor,
  ) {
    this.assertHasUpdates(dto);
    const current = await this.prisma.master_qualification.findUnique({
      where: { uid },
    });
    if (!current) throw new NotFoundException("Qualification not found");

    const scope = this.mergeScope(dto, current);
    await this.validateScope(scope);
    await this.ensureUniqueQualification(
      scope,
      dto.name ?? current.name,
      dto.abbreviation ?? current.abbreviation,
      uid,
    );

    try {
      const record = await this.prisma.master_qualification.update({
        where: { uid },
        data: {
          central_account_uid: scope.centralAccountUid,
          organization_uid: scope.organizationUid,
          center_uid: scope.centerUid,
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.abbreviation !== undefined
            ? { abbreviation: dto.abbreviation }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          updated_by: admin.uid,
          updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
      });
      return this.toQualificationDto(record);
    } catch (error) {
      this.handleWriteError(error, "Qualification");
    }
  }

  async deleteQualification(uid: string, admin: SuperAdminActor) {
    const current = await this.prisma.master_qualification.findUnique({
      where: { uid },
      select: { uid: true },
    });
    if (!current) throw new NotFoundException("Qualification not found");

    const record = await this.prisma.master_qualification.update({
      where: { uid },
      data: {
        status: Status.INACTIVE,
        updated_by: admin.uid,
        updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
      },
    });
    return this.toQualificationDto(record);
  }

  async listSpecialties(query: ListMasterDataQueryDto) {
    const { page, limit, skip } = getPagination(query);
    const where = this.specialtyWhere(query);
    const [records, total] = await Promise.all([
      this.prisma.master_specialty.findMany({
        where,
        orderBy: [{ name: "asc" }, { uid: "asc" }],
        skip,
        take: limit,
      }),
      this.prisma.master_specialty.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toSpecialtyDto(record)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getSpecialty(uid: string) {
    const record = await this.prisma.master_specialty.findUnique({
      where: { uid },
    });
    if (!record) throw new NotFoundException("Specialty not found");
    return this.toSpecialtyDto(record);
  }

  async createSpecialty(dto: CreateMasterSpecialtyDto, admin: SuperAdminActor) {
    const scope = this.scopeFromDto(dto);
    await this.validateScope(scope);
    await this.ensureUniqueSpecialty(scope, dto.name);

    try {
      const record = await this.prisma.master_specialty.create({
        data: {
          ...(dto.uid ? { uid: dto.uid } : {}),
          central_account_uid: scope.centralAccountUid,
          organization_uid: scope.organizationUid,
          center_uid: scope.centerUid,
          name: dto.name,
          status: dto.status ?? Status.ACTIVE,
          created_by: admin.uid,
          created_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
      });
      return this.toSpecialtyDto(record);
    } catch (error) {
      this.handleWriteError(error, "Specialty");
    }
  }

  async updateSpecialty(
    uid: string,
    dto: UpdateMasterSpecialtyDto,
    admin: SuperAdminActor,
  ) {
    this.assertHasUpdates(dto);
    const current = await this.prisma.master_specialty.findUnique({
      where: { uid },
    });
    if (!current) throw new NotFoundException("Specialty not found");

    const scope = this.mergeScope(dto, current);
    await this.validateScope(scope);
    await this.ensureUniqueSpecialty(scope, dto.name ?? current.name, uid);

    try {
      const record = await this.prisma.master_specialty.update({
        where: { uid },
        data: {
          central_account_uid: scope.centralAccountUid,
          organization_uid: scope.organizationUid,
          center_uid: scope.centerUid,
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          updated_by: admin.uid,
          updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
        },
      });
      return this.toSpecialtyDto(record);
    } catch (error) {
      this.handleWriteError(error, "Specialty");
    }
  }

  async deleteSpecialty(uid: string, admin: SuperAdminActor) {
    const current = await this.prisma.master_specialty.findUnique({
      where: { uid },
      select: { uid: true },
    });
    if (!current) throw new NotFoundException("Specialty not found");

    const record = await this.prisma.master_specialty.update({
      where: { uid },
      data: {
        status: Status.INACTIVE,
        updated_by: admin.uid,
        updated_by_user_type: CreatedByUserType.SUPER_ADMIN,
      },
    });
    return this.toSpecialtyDto(record);
  }

  private qualificationWhere(
    query: ListMasterDataQueryDto,
  ): Prisma.master_qualificationWhereInput {
    const search = query.search?.trim();
    return {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
              { abbreviation: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
  }

  private specialtyWhere(
    query: ListMasterDataQueryDto,
  ): Prisma.master_specialtyWhereInput {
    const search = query.search?.trim();
    return {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
  }

  private scopeFromDto(dto: {
    centralAccountUid?: string | null;
    organizationUid?: string | null;
    centerUid?: string | null;
  }): MasterDataScope {
    return {
      centralAccountUid: dto.centralAccountUid ?? null,
      organizationUid: dto.organizationUid ?? null,
      centerUid: dto.centerUid ?? null,
    };
  }

  private mergeScope(
    dto: {
      centralAccountUid?: string | null;
      organizationUid?: string | null;
      centerUid?: string | null;
    },
    current: {
      central_account_uid: string | null;
      organization_uid: string | null;
      center_uid: string | null;
    },
  ): MasterDataScope {
    return {
      centralAccountUid:
        dto.centralAccountUid !== undefined
          ? dto.centralAccountUid
          : current.central_account_uid,
      organizationUid:
        dto.organizationUid !== undefined
          ? dto.organizationUid
          : current.organization_uid,
      centerUid:
        dto.centerUid !== undefined ? dto.centerUid : current.center_uid,
    };
  }

  private async ensureUniqueQualification(
    scope: MasterDataScope,
    name: string,
    abbreviation: string,
    excludeUid?: string,
  ): Promise<void> {
    const existing = await this.prisma.master_qualification.findFirst({
      where: {
        central_account_uid: scope.centralAccountUid,
        organization_uid: scope.organizationUid,
        center_uid: scope.centerUid,
        ...(excludeUid ? { uid: { not: excludeUid } } : {}),
        OR: [
          { name: { equals: name, mode: "insensitive" } },
          { abbreviation: { equals: abbreviation, mode: "insensitive" } },
        ],
      },
      select: { uid: true, name: true, abbreviation: true },
    });

    if (!existing) return;

    if (existing.name.toLowerCase() === name.toLowerCase()) {
      throw new ConflictException(
        "A qualification with this name already exists in this scope",
      );
    }

    throw new ConflictException(
      "A qualification with this abbreviation already exists in this scope",
    );
  }

  private async ensureUniqueSpecialty(
    scope: MasterDataScope,
    name: string,
    excludeUid?: string,
  ): Promise<void> {
    const existing = await this.prisma.master_specialty.findFirst({
      where: {
        central_account_uid: scope.centralAccountUid,
        organization_uid: scope.organizationUid,
        center_uid: scope.centerUid,
        ...(excludeUid ? { uid: { not: excludeUid } } : {}),
        name: { equals: name, mode: "insensitive" },
      },
      select: { uid: true },
    });

    if (existing) {
      throw new ConflictException(
        "A specialty with this name already exists in this scope",
      );
    }
  }

  private async validateScope(scope: MasterDataScope): Promise<void> {
    if (scope.organizationUid && !scope.centralAccountUid) {
      throw new BadRequestException(
        "An organization-scoped record requires a central account",
      );
    }
    if (
      scope.centerUid &&
      (!scope.organizationUid || !scope.centralAccountUid)
    ) {
      throw new BadRequestException(
        "A center-scoped record requires a central account and organization",
      );
    }

    if (scope.centralAccountUid) {
      const account = await this.prisma.central_account.findUnique({
        where: { uid: scope.centralAccountUid },
        select: { uid: true },
      });
      if (!account) throw new NotFoundException("Central account not found");
    }

    if (scope.organizationUid) {
      const organization = await this.prisma.organization.findFirst({
        where: {
          uid: scope.organizationUid,
          central_account_uid: scope.centralAccountUid!,
        },
        select: { uid: true },
      });
      if (!organization) {
        throw new NotFoundException(
          "Organization not found in the selected central account",
        );
      }
    }

    if (scope.centerUid) {
      const center = await this.prisma.center.findFirst({
        where: {
          uid: scope.centerUid,
          organization_uid: scope.organizationUid!,
          central_account_uid: scope.centralAccountUid!,
        },
        select: { uid: true },
      });
      if (!center) {
        throw new NotFoundException(
          "Center not found in the selected organization and central account",
        );
      }
    }
  }

  private assertHasUpdates(
    dto: UpdateMasterQualificationDto | UpdateMasterSpecialtyDto,
  ): void {
    if (
      ![
        dto.centralAccountUid,
        dto.organizationUid,
        dto.centerUid,
        dto.name,
        "abbreviation" in dto ? dto.abbreviation : undefined,
        dto.status,
      ].some((value) => value !== undefined)
    ) {
      throw new BadRequestException("At least one field must be provided");
    }
  }

  private handleWriteError(error: unknown, resource: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new ConflictException(`${resource} UID is already in use`);
      }
      if (error.code === "P2003" || error.code === "P2004") {
        throw new BadRequestException(
          `${resource} tenant scope does not match an existing account, organization, and center`,
        );
      }
    }
    throw error;
  }

  private toQualificationDto(record: QualificationRecord) {
    return {
      id: record.id,
      uid: record.uid,
      centralAccountUid: record.central_account_uid,
      organizationUid: record.organization_uid,
      centerUid: record.center_uid,
      name: record.name,
      abbreviation: record.abbreviation,
      status: record.status,
      createdBy: record.created_by,
      createdByUserType: record.created_by_user_type,
      updatedBy: record.updated_by,
      updatedByUserType: record.updated_by_user_type,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    };
  }

  private toSpecialtyDto(record: SpecialtyRecord) {
    return {
      id: record.id,
      uid: record.uid,
      centralAccountUid: record.central_account_uid,
      organizationUid: record.organization_uid,
      centerUid: record.center_uid,
      name: record.name,
      status: record.status,
      createdBy: record.created_by,
      createdByUserType: record.created_by_user_type,
      updatedBy: record.updated_by,
      updatedByUserType: record.updated_by_user_type,
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    };
  }
}
