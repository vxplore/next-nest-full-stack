import { ConflictException, Injectable } from "@nestjs/common";
import {
  CreatedByUserType,
  OrganizationAccessRole,
  OrganizationUserType,
  Status,
} from "../../../../prisma/generated/prisma/client";
import { createUid, isUidCollision, withUidRetry } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateClinicBasicsDto } from "./dto/create-clinic.dto";

@Injectable()
export class ClinicService {
  constructor(private readonly prisma: PrismaService) {}

  async createBasics(dto: CreateClinicBasicsDto, adminUid: string) {
    const addressJson = JSON.stringify({
      street: dto.street,
      city: dto.city,
      state: dto.state,
      zip: dto.zip,
      ...(dto.country ? { country: dto.country } : {}),
    });

    try {
      return await withUidRetry(() =>
        this.prisma.$transaction(async (transaction) => {
          const centralAccount = await transaction.central_account.create({
            data: {
              uid: createUid(),
              name: dto.organizationName,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
            select: { uid: true },
          });

          const owner = await transaction.organization_user.create({
            data: {
              uid: createUid(),
              central_account_uid: centralAccount.uid,
              name: dto.contactName,
              email: dto.contactEmail,
              phone: dto.contactPhone ?? null,
              type: OrganizationUserType.OWNER,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
            select: { uid: true },
          });

          await transaction.central_account.update({
            where: { uid: centralAccount.uid },
            data: { owner_user_uid: owner.uid },
          });

          const organization = await transaction.organization.create({
            data: {
              uid: createUid(),
              central_account_uid: centralAccount.uid,
              name: dto.organizationName,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
            select: { uid: true },
          });

          const center = await transaction.center.create({
            data: {
              uid: createUid(),
              central_account_uid: centralAccount.uid,
              organization_uid: organization.uid,
              name: dto.clinicName,
              code: dto.identifier,
              timezone: dto.timezone || "America/New_York",
              address: addressJson,
              email: dto.contactEmail,
              phone: dto.contactPhone ?? null,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
            select: { uid: true },
          });

          const branding = await transaction.center_branding.create({
            data: {
              uid: createUid(),
              center_uid: center.uid,
              website_url: dto.website ?? null,
              icon_path: dto.iconPath ?? null,
              logo_path: dto.logoPath ?? null,
            },
            select: { uid: true },
          });

          await transaction.organization_user_organization_access.create({
            data: {
              uid: createUid(),
              user_uid: owner.uid,
              organization_uid: organization.uid,
              central_account_uid: centralAccount.uid,
              role: OrganizationAccessRole.ORG_ADMIN,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
          });

          await transaction.organization_user_access.create({
            data: {
              uid: createUid(),
              user_uid: owner.uid,
              center_uid: center.uid,
              organization_uid: organization.uid,
              central_account_uid: centralAccount.uid,
              role: OrganizationAccessRole.ORG_ADMIN,
              status: Status.PENDING,
              created_by: adminUid,
              created_by_user_type: CreatedByUserType.SUPER_ADMIN,
            },
          });

          return {
            centralAccountUid: centralAccount.uid,
            organizationUid: organization.uid,
            centerUid: center.uid,
            centerBrandingUid: branding.uid,
            organizationUserUid: owner.uid,
          };
        }),
      );
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002" &&
        !isUidCollision(error)
      ) {
        throw new ConflictException(
          "Clinic identifier or contact already exists",
        );
      }
      throw error;
    }
  }
}
