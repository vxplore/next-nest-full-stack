"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnboardingService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_service_1 = require("../../prisma/prisma.service");
const uid_1 = require("../../../common/uid");
const api_response_1 = require("../../../common/helper/api-response");
const otp_delivery_service_1 = require("../../../common/services/otp-delivery.service");
const file_upload_service_1 = require("../../file-upload/file-upload.service");
const file_outbox_service_1 = require("../../file-upload/file-outbox.service");
const OTP_TTL_MS = 5 * 60 * 1000;
let OnboardingService = class OnboardingService {
    constructor(prisma, otpDeliveryService, fileUploadService, fileOutboxService) {
        this.prisma = prisma;
        this.otpDeliveryService = otpDeliveryService;
        this.fileUploadService = fileUploadService;
        this.fileOutboxService = fileOutboxService;
        // todo: Replace process-local OTP and verification maps with shared expiring
        // storage and implement real production email/mobile delivery.
        this.pendingOtps = new Map();
        this.verifiedOtpTokens = new Map();
    }
    otpKey(email, phone) {
        return `${email.trim().toLowerCase()}\u0000${phone.trim()}`;
    }
    removeExpiredOtpRecords(now = Date.now()) {
        for (const [key, record] of this.pendingOtps) {
            if (record.expiresAt <= now)
                this.pendingOtps.delete(key);
        }
        for (const [token, record] of this.verifiedOtpTokens) {
            if (record.expiresAt <= now)
                this.verifiedOtpTokens.delete(token);
        }
    }
    async sendOnboardingOtps(email, phone) {
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phone.trim();
        if (await this.checkOwnerExists(normalizedEmail, normalizedPhone)) {
            throw new common_1.ConflictException("This email or mobile number is already registered with an organization or center.");
        }
        if (process.env.NODE_ENV === "production") {
            throw new common_1.ServiceUnavailableException("Onboarding OTP delivery is not configured.");
        }
        this.removeExpiredOtpRecords();
        const emailOtp = (0, crypto_1.randomInt)(100000, 1000000).toString();
        const phoneOtp = (0, crypto_1.randomInt)(100000, 1000000).toString();
        await Promise.all([
            this.otpDeliveryService.sendEmailOtpFake(normalizedEmail, emailOtp),
            this.otpDeliveryService.sendSmsOtpFake(normalizedPhone, phoneOtp),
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
    async verifyOnboardingOtps(dto) {
        const email = dto.email.trim().toLowerCase();
        const phone = dto.phone.trim();
        const key = this.otpKey(email, phone);
        const pending = this.pendingOtps.get(key);
        if (!pending || pending.expiresAt <= Date.now()) {
            this.pendingOtps.delete(key);
            throw new common_1.BadRequestException("Onboarding OTPs are invalid or expired.");
        }
        if (pending.emailOtp !== dto.emailOtp ||
            pending.phoneOtp !== dto.phoneOtp) {
            throw new common_1.BadRequestException("Onboarding OTPs are invalid or expired.");
        }
        this.pendingOtps.delete(key);
        const verificationToken = (0, crypto_1.randomBytes)(32).toString("hex");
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
    assertVerificationToken(dto) {
        this.removeExpiredOtpRecords();
        const verification = this.verifiedOtpTokens.get(dto.verificationToken);
        if (!verification ||
            verification.email !== dto.ownerEmail.trim().toLowerCase() ||
            verification.phone !== dto.ownerPhone.trim()) {
            throw new common_1.BadRequestException("Verify the owner email and phone before submitting onboarding.");
        }
    }
    async checkOwnerExists(email, phone) {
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
    async submitOnboardingApplication(dto) {
        // todo: Reserve email and phone atomically and consume the verified OTP token
        // as part of one idempotent onboarding transaction.
        if (Buffer.byteLength(dto.password, "utf8") > 72) {
            throw new common_1.BadRequestException("Password must be at most 72 UTF-8 bytes");
        }
        const email = dto.ownerEmail.trim().toLowerCase();
        const phone = dto.ownerPhone.trim();
        this.assertVerificationToken(dto);
        if (await this.checkOwnerExists(email, phone)) {
            throw new common_1.ConflictException("This email or mobile number is already registered with an organization or center.");
        }
        const passwordHash = await bcryptjs_1.default.hash(dto.password, 12);
        const result = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (transaction) => {
            const application = await transaction.onboarding_application.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
                    uid: (0, uid_1.createUid)(),
                    status: "PENDING",
                    created_by_user_type: "SYSTEM",
                },
                select: { uid: true },
            });
            const owner = await transaction.organization_user.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
                    uid: (0, uid_1.createUid)(),
                    central_account_uid: centralAccount.uid,
                    name: dto.organizationName.trim(),
                    status: "PENDING",
                    created_by_user_type: "SYSTEM",
                },
                select: { uid: true },
            });
            const center = await transaction.center.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
            await transaction.organization_user_access.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
                    uid: (0, uid_1.createUid)(),
                    onboarding_application_uid: application.uid,
                    event_type: "application_submitted",
                    description: "Onboarding submitted and tenant entities created pending approval.",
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
                    uid: (0, uid_1.createUid)(),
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
            return (0, api_response_1.apiSuccess)({
                uid: application.uid,
                status: "PENDING",
                centralAccountUid: centralAccount.uid,
                organizationUid: organization.uid,
                centerUid: center.uid,
                ownerUserUid: owner.uid,
            }, "Onboarding submitted and pending review.");
        }));
        this.verifiedOtpTokens.delete(dto.verificationToken);
        if (dto.documentUploadUids?.length) {
            await this.fileOutboxService.processPendingJobs().catch(() => undefined);
        }
        return result;
    }
    async approveOnboarding(centralAccountUid, adminUid) {
        const result = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (transaction) => {
            const account = await transaction.central_account.findUnique({
                where: { uid: centralAccountUid },
                include: {
                    organizations: { include: { centers: true } },
                    users: {
                        include: {
                            center_accesses: true,
                        },
                    },
                    provisioning_attempts: {
                        include: { onboarding_application: true },
                    },
                },
            });
            if (!account)
                throw new common_1.NotFoundException("Clinic account not found");
            if (account.status !== "PENDING" ||
                account.organizations.length === 0 ||
                account.organizations.some((organization) => organization.status !== "PENDING" ||
                    organization.centers.length === 0 ||
                    organization.centers.some((center) => center.status !== "PENDING")) ||
                account.users.length === 0 ||
                account.users.some((user) => user.status !== "PENDING" ||
                    user.center_accesses.length === 0 ||
                    user.center_accesses.some((access) => access.status !== "PENDING")) ||
                account.provisioning_attempts.length === 0 ||
                account.provisioning_attempts.some((attempt) => attempt.status !== "COMPLETED" ||
                    attempt.onboarding_application.status !== "SUBMITTED")) {
                throw new common_1.ConflictException("Clinic onboarding is not awaiting approval");
            }
            const admin = await transaction.admin.findUnique({
                where: { uid: adminUid },
                select: { id: true },
            });
            if (!admin)
                throw new common_1.NotFoundException("Approving admin not found");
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
                        uid: (0, uid_1.createUid)(),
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
                    await this.fileUploadService.transferOnboardingFilesToOrganization(transaction, {
                        applicationUid: attempt.onboarding_application_uid,
                        organizationUid: attempt.organization_uid,
                    });
                }
            }
            return (0, api_response_1.apiSuccess)({
                centralAccountUid: account.uid,
                organizationUids: account.organizations.map((organization) => organization.uid),
                centerUids: account.organizations.flatMap((organization) => organization.centers.map((center) => center.uid)),
                status: "ACTIVE",
            }, "Clinic onboarding approved.");
        }));
        await this.fileOutboxService.processPendingJobs().catch(() => undefined);
        return result;
    }
};
exports.OnboardingService = OnboardingService;
exports.OnboardingService = OnboardingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        otp_delivery_service_1.OtpDeliveryService,
        file_upload_service_1.FileUploadService,
        file_outbox_service_1.FileOutboxService])
], OnboardingService);
