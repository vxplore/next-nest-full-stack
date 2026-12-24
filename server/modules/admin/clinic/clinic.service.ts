import { ConflictException, Injectable } from "@nestjs/common";
import {
  CreatedByUserType,
  OrganizationAccessRole,
  OrganizationUserType,
  Status,
} from "../../../../prisma/generated/prisma/client";
import { createUid, isUidCollision, withUidRetry } from "../../../common/uid";
import { FileOutboxService } from "../../file-upload/file-outbox.service";
import { FileUploadService } from "../../file-upload/file-upload.service";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateClinicBasicsDto } from "./dto/create-clinic.dto";

@Injectable()
export class ClinicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
    private readonly fileOutboxService: FileOutboxService,
  ) {}

  async createBasics(dto: CreateClinicBasicsDto, adminUid: string) {
    const addressJson = JSON.stringify({
      street: dto.street,
      city: dto.city,
      state: dto.state,
      zip: dto.zip,
      ...(dto.country ? { country: dto.country } : {}),
    });

    try {
      const result = await withUidRetry(() =>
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
            select: { uid: true, name: true },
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

          const fileUids = [dto.logoFileUid, dto.iconFileUid].filter(
            (uid): uid is string => Boolean(uid),
          );
          const categoryByFileUid: Record<string, string> = {
            ...(dto.logoFileUid ? { [dto.logoFileUid]: "clinic_logo" } : {}),
            ...(dto.iconFileUid ? { [dto.iconFileUid]: "clinic_icon" } : {}),
          };
          const attachedKeys =
            fileUids.length > 0
              ? await this.fileUploadService.attachTempFilesToOrganization(
                  transaction,
                  {
                    fileUploadUids: fileUids,
                    organizationUid: organization.uid,
                    organizationName: organization.name,
                    centralAccountUid: centralAccount.uid,
                    centerUid: center.uid,
                    categoryByFileUid,
                    actor: {
                      actorUid: adminUid,
                      actorType: "PLATFORM_ADMIN",
                    },
                  },
                )
              : new Map<string, string>();

          const resolvedLogoPath =
            (dto.logoFileUid ? attachedKeys.get(dto.logoFileUid) : undefined) ??
            dto.logoPath ??
            null;
          const resolvedIconPath =
            (dto.iconFileUid ? attachedKeys.get(dto.iconFileUid) : undefined) ??
            dto.iconPath ??
            null;

          const branding = await transaction.center_branding.create({
            data: {
              uid: createUid(),
              center_uid: center.uid,
              website_url: dto.website ?? null,
              icon_path: resolvedIconPath,
              logo_path: resolvedLogoPath,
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

      if (dto.logoFileUid || dto.iconFileUid) {
        await this.fileOutboxService
          .processPendingJobs()
          .catch(() => undefined);
      }

      return result;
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
