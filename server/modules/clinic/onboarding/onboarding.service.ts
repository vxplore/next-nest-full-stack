import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomBytes, randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { createUid, withUidRetry } from "../../../common/uid";
import { apiSuccess } from "../../../common/helper/api-response";
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { FileUploadService } from "../../file-upload/file-upload.service";
import { FileOutboxService } from "../../file-upload/file-outbox.service";
import {
  SubmitClinicOnboardingDto,
  VerifyOnboardingOtpDto,
} from "./dto/req/onboarding.dto";

const OTP_TTL_MS = 5 * 60 * 1000;

type PendingOnboardingOtp = {
  emailOtp: string;
  phoneOtp: string;
  expiresAt: number;
};

type VerifiedOnboardingOtp = {
  email: string;
  phone: string;
  expiresAt: number;
};

@Injectable()
export class OnboardingService {
  // todo: Replace process-local OTP and verification maps with shared expiring
  // storage and implement real production email/mobile delivery.
  private readonly pendingOtps = new Map<string, PendingOnboardingOtp>();
  private readonly verifiedOtpTokens = new Map<string, VerifiedOnboardingOtp>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly otpDeliveryService: OtpDeliveryService,
    private readonly fileUploadService: FileUploadService,
    private readonly fileOutboxService: FileOutboxService,
  ) {}

  private otpKey(email: string, phone: string): string {
    return `${email.trim().toLowerCase()}\u0000${phone.trim()}`;
  }

  private removeExpiredOtpRecords(now = Date.now()): void {
    for (const [key, record] of this.pendingOtps) {
      if (record.expiresAt <= now) this.pendingOtps.delete(key);
    }
    for (const [token, record] of this.verifiedOtpTokens) {
      if (record.expiresAt <= now) this.verifiedOtpTokens.delete(token);
    }
  }

  async sendOnboardingOtps(email: string, phone: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (await this.checkOwnerExists(normalizedEmail, normalizedPhone)) {
      throw new ConflictException(
        "This email or mobile number is already registered with an organization or center.",
      );
    }
    if (process.env.NODE_ENV === "production") {
      throw new ServiceUnavailableException(
        "Onboarding OTP delivery is not configured.",
      );
    }

    this.removeExpiredOtpRecords();
    const emailOtp = randomInt(100000, 1000000).toString();
    const phoneOtp = randomInt(100000, 1000000).toString();

    await Promise.all([
      this.otpDeliveryService.sendEmailOtp(normalizedEmail, emailOtp),
      this.otpDeliveryService.sendSmsOtp(normalizedPhone, phoneOtp),
    ]);

    this.pendingOtps.set(this.otpKey(normalizedEmail, normalizedPhone), {
      emailOtp,
      phoneOtp,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    return {
      emailSent: true,
      phoneSent: true,
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  async verifyOnboardingOtps(dto: VerifyOnboardingOtpDto) {
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const key = this.otpKey(email, phone);
    const pending = this.pendingOtps.get(key);

    if (!pending || pending.expiresAt <= Date.now()) {
      this.pendingOtps.delete(key);
      throw new BadRequestException("Onboarding OTPs are invalid or expired.");
    }
    if (
      pending.emailOtp !== dto.emailOtp ||
      pending.phoneOtp !== dto.phoneOtp
    ) {
      throw new BadRequestException("Onboarding OTPs are invalid or expired.");
    }

    this.pendingOtps.delete(key);
    const verificationToken = randomBytes(32).toString("hex");
    this.verifiedOtpTokens.set(verificationToken, {
      email,
      phone,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    return {
      emailVerified: true,
      phoneVerified: true,
      verificationToken,
    };
  }

  private assertVerificationToken(dto: SubmitClinicOnboardingDto): void {
    this.removeExpiredOtpRecords();
    const verification = this.verifiedOtpTokens.get(dto.verificationToken);
    if (
      !verification ||
      verification.email !== dto.ownerEmail.trim().toLowerCase() ||
      verification.phone !== dto.ownerPhone.trim()
    ) {
      throw new BadRequestException(
        "Verify the owner email and phone before submitting onboarding.",
      );
    }
  }

  async checkOwnerExists(email: string, phone: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const [owner, center, application] = await Promise.all([
      this.prisma.organization_user.findFirst({
        where: { email: normalizedEmail },
        select: { id: true },
      }),
      this.prisma.center.findFirst({
        where: {
          OR: [{ email: normalizedEmail }, { phone: normalizedPhone }],
        },
        select: { id: true },
      }),
      this.prisma.onboarding_application.findFirst({
        where: {
          status: {
            in: [
              "SUBMITTED",
              "APPROVED",
              "INVITED",
              "PROVISIONING",
              "COMPLETED",
            ],
          },
          OR: [
            { owner_email: normalizedEmail },
            { owner_phone: normalizedPhone },
          ],
        },
        select: { id: true },
      }),
    ]);

    return Boolean(owner || center || application);
  }

  async submitOnboardingApplication(dto: SubmitClinicOnboardingDto) {
    // todo: Reserve email and phone atomically and consume the verified OTP token
    // as part of one idempotent onboarding transaction.
    if (Buffer.byteLength(dto.password, "utf8") > 72) {
      throw new BadRequestException("Password must be at most 72 UTF-8 bytes");
    }

    const email = dto.ownerEmail.trim().toLowerCase();
    const phone = dto.ownerPhone.trim();
    this.assertVerificationToken(dto);
    if (await this.checkOwnerExists(email, phone)) {
      throw new ConflictException(
        "This email or mobile number is already registered with an organization or center.",
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const result = await withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const application = await transaction.onboarding_application.create({
          data: {
            uid: createUid(),
            initiated_by_type: "CUSTOMER",
            initiated_by_customer_contact: email,
            organization_name: dto.organizationName.trim(),
            initial_center_name: dto.initialCenterName.trim(),
            owner_name: dto.ownerName.trim(),
            owner_email: email,
            owner_phone: phone,
            status: "SUBMITTED",
            created_by_user_type: "SYSTEM",
          },
          select: { uid: true },
        });

        const centralAccount = await transaction.central_account.create({
          data: {
            uid: createUid(),
            status: "PENDING",
            created_by_user_type: "SYSTEM",
          },
          select: { uid: true },
        });

        const owner = await transaction.organization_user.create({
          data: {
            uid: createUid(),
            central_account_uid: centralAccount.uid,
            name: dto.ownerName.trim(),
            type: "OWNER",
            email,
            password_hash: passwordHash,
            status: "PENDING",
            created_by_user_type: "SYSTEM",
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
            name: dto.organizationName.trim(),
            status: "PENDING",
            created_by_user_type: "SYSTEM",
          },
          select: { uid: true },
        });

        const center = await transaction.center.create({
          data: {
            uid: createUid(),
            central_account_uid: centralAccount.uid,
            organization_uid: organization.uid,
            name: dto.initialCenterName.trim(),
            address: dto.initialCenterAddress?.trim() || null,
            email,
            phone: dto.initialCenterPhone?.trim() || null,
            timezone: dto.initialCenterTimezone?.trim() || "Asia/Kolkata",
            status: "PENDING",
            created_by_user_type: "SYSTEM",
          },
          select: { uid: true },
        });

        await transaction.organization_user_organization_access.create({
          data: {
            uid: createUid(),
            user_uid: owner.uid,
            organization_uid: organization.uid,
            central_account_uid: centralAccount.uid,
            role: "ORG_ADMIN",
            status: "PENDING",
            created_by_user_type: "SYSTEM",
          },
        });

        await transaction.organization_user_access.create({
          data: {
            uid: createUid(),
            user_uid: owner.uid,
            center_uid: center.uid,
            organization_uid: organization.uid,
            central_account_uid: centralAccount.uid,
            role: "ORG_ADMIN",
            status: "PENDING",
            created_by_user_type: "SYSTEM",
          },
        });

        await transaction.onboarding_event.create({
          data: {
            uid: createUid(),
            onboarding_application_uid: application.uid,
            event_type: "application_submitted",
            description:
              "Onboarding submitted and tenant entities created pending approval.",
            actor_type: "CUSTOMER",
            metadata: {
              centralAccountUid: centralAccount.uid,
              organizationUid: organization.uid,
              centerUid: center.uid,
            },
            created_by_user_type: "SYSTEM",
          },
        });

        await transaction.onboarding_provisioning_attempt.create({
          data: {
            uid: createUid(),
            onboarding_application_uid: application.uid,
            idempotency_key: `clinic-onboarding:${application.uid}`,
            central_account_uid: centralAccount.uid,
            organization_uid: organization.uid,
            center_uid: center.uid,
            owner_user_uid: owner.uid,
            status: "COMPLETED",
            started_at: new Date(),
            completed_at: new Date(),
            created_by_user_type: "SYSTEM",
          },
        });

        if (dto.documentUploadUids?.length) {
          await this.fileUploadService.attachToOnboarding(transaction, {
            fileUploadUids: dto.documentUploadUids,
            applicationUid: application.uid,
            actor: {
              actorType: "CUSTOMER",
              ownershipToken: dto.uploadOwnershipToken,
            },
          });
        }

        return apiSuccess(
          {
            uid: application.uid,
            status: "PENDING",
            centralAccountUid: centralAccount.uid,
            organizationUid: organization.uid,
            centerUid: center.uid,
            ownerUserUid: owner.uid,
          },
          "Onboarding submitted and pending review.",
        );
      }),
    );
    this.verifiedOtpTokens.delete(dto.verificationToken);
    if (dto.documentUploadUids?.length) {
      await this.fileOutboxService.processPendingJobs().catch(() => undefined);
    }
    return result;
  }

  async approveOnboarding(centralAccountUid: string, adminUid: string) {
    const result = await withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const account = await transaction.central_account.findUnique({
          where: { uid: centralAccountUid },
          include: {
            organizations: { include: { centers: true } },
            users: {
              include: {
                organization_accesses: true,
                center_accesses: true,
              },
            },
            provisioning_attempts: {
              include: { onboarding_application: true },
            },
          },
        });
        if (!account) throw new NotFoundException("Clinic account not found");
        if (
          account.status !== "PENDING" ||
          account.organizations.length === 0 ||
          account.organizations.some(
            (organization) =>
              organization.status !== "PENDING" ||
              organization.centers.length === 0 ||
              organization.centers.some(
                (center) => center.status !== "PENDING",
              ),
          ) ||
          account.users.length === 0 ||
          account.users.some(
            (user) =>
              user.status !== "PENDING" ||
              user.organization_accesses.length === 0 ||
              user.organization_accesses.some(
                (access) => access.status !== "PENDING",
              ) ||
              user.center_accesses.length === 0 ||
              user.center_accesses.some(
                (access) => access.status !== "PENDING",
              ),
          ) ||
          account.provisioning_attempts.length === 0 ||
          account.provisioning_attempts.some(
            (attempt) =>
              attempt.status !== "COMPLETED" ||
              attempt.onboarding_application.status !== "SUBMITTED",
          )
        ) {
          throw new ConflictException(
            "Clinic onboarding is not awaiting approval",
          );
        }

        const admin = await transaction.admin.findUnique({
          where: { uid: adminUid },
          select: { id: true },
        });
        if (!admin) throw new NotFoundException("Approving admin not found");

        const now = new Date();
        await transaction.central_account.update({
          where: { uid: account.uid },
          data: { status: "ACTIVE" },
        });
        await transaction.organization.updateMany({
          where: { central_account_uid: account.uid, status: "PENDING" },
          data: { status: "ACTIVE" },
        });
        await transaction.center.updateMany({
          where: { central_account_uid: account.uid, status: "PENDING" },
          data: { status: "ACTIVE" },
        });
        await transaction.organization_user.updateMany({
          where: { central_account_uid: account.uid, status: "PENDING" },
          data: { status: "ACTIVE" },
        });
        await transaction.organization_user_organization_access.updateMany({
          where: { central_account_uid: account.uid, status: "PENDING" },
          data: { status: "ACTIVE", valid_from: now },
        });
        await transaction.organization_user_access.updateMany({
          where: { central_account_uid: account.uid, status: "PENDING" },
          data: { status: "ACTIVE", valid_from: now },
        });

        for (const attempt of account.provisioning_attempts) {
          await transaction.onboarding_application.update({
            where: { uid: attempt.onboarding_application_uid },
            data: {
              status: "APPROVED",
              reviewed_by_id: admin.id,
              reviewed_at: now,
            },
          });
          await transaction.onboarding_event.create({
            data: {
              uid: createUid(),
              onboarding_application_uid: attempt.onboarding_application_uid,
              event_type: "application_approved",
              description: "Clinic onboarding approved by a platform admin.",
              actor_type: "PLATFORM_ADMIN",
              actor_id: admin.id,
              metadata: { centralAccountUid: account.uid },
              created_by: adminUid,
              created_by_user_type: "PLATFORM_ADMIN",
            },
          });

          if (attempt.organization_uid) {
            await this.fileUploadService.transferOnboardingFilesToOrganization(
              transaction,
              {
                applicationUid: attempt.onboarding_application_uid,
                organizationUid: attempt.organization_uid,
              },
            );
          }
        }

        return apiSuccess(
          {
            centralAccountUid: account.uid,
            organizationUids: account.organizations.map(
              (organization) => organization.uid,
            ),
            centerUids: account.organizations.flatMap((organization) =>
              organization.centers.map((center) => center.uid),
            ),
            status: "ACTIVE",
          },
          "Clinic onboarding approved.",
        );
      }),
    );

    await this.fileOutboxService.processPendingJobs().catch(() => undefined);
    return result;
  }
}
