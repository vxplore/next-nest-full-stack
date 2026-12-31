import { randomInt } from "node:crypto";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { FormSubmissionStatus } from "../../../prisma/generated/prisma/enums";
import type { Prisma } from "../../../prisma/generated/prisma/client";
import type {
  SaveHealthFormDraftDto,
  SubmitHealthFormDto,
} from "./dtos/req/health-form.dto";
import { plainToInstance } from "class-transformer";
import * as jwt from "jsonwebtoken";
import { PrismaService } from "../prisma/prisma.service";
import { OtpDeliveryService } from "../../common/services/otp-delivery.service";
import { SendPatientOtpDto } from "./dtos/req/send-otp.dto";
import { VerifyPatientOtpDto } from "./dtos/req/verify-otp.dto";
import { UpdatePatientDetailsDto } from "./dtos/req/update-patient-details.dto";
import { SendOtpResponseDto } from "./dtos/res/otp-response.dto";
import { PatientDetailsResponseDto } from "./dtos/res/patient-details-response.dto";
import type { PatientTokenPayload } from "./guards/patient-auth.guard";

type OtpEntry = {
  otp: string;
  patientUid: string;
  centerUid: string;
  expiresAt: number;
};

@Injectable()
export class PatientService {
  // In-memory OTP store for development/fake delivery.
  // TODO: Replace with Redis or database-backed OTP store in production.
  private readonly otpStore = new Map<string, OtpEntry>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly otpDeliveryService: OtpDeliveryService,
  ) {}

  async getContext(centerUid: string, patientUid?: string) {
    const center = await this.prisma.center.findUnique({
      where: { uid: centerUid },
    });

    if (!center) {
      throw new NotFoundException("Clinic not found.");
    }

    let patientFirstName: string | undefined;
    if (patientUid) {
      const patient = await this.prisma.patient.findFirst({
        where: { uid: patientUid, center_uid: centerUid, status: "ACTIVE" },
        select: { name: true },
      });
      if (patient?.name) {
        patientFirstName = patient.name.trim().split(/\s+/)[0];
      }
    }

    return {
      clinicName: center.name,
      clinicSubtitle: center.address ?? null,
      clinicPhone: center.phone ?? null,
      patientFirstName,
    };
  }

  async sendOtp(dto: SendPatientOtpDto): Promise<SendOtpResponseDto> {
    const raw = dto.identifier.trim();
    const isEmail = raw.includes("@");
    const patient = await this.findPatientByIdentifier(raw, dto.centerUid);

    if (!patient) {
      throw new NotFoundException(
        "No patient record found for that email or phone number.",
      );
    }

    const otp = String(randomInt(10000, 100000));

    const key = this.otpKey(raw, patient.center_uid);
    this.otpStore.set(key, {
      otp,
      patientUid: patient.uid,
      centerUid: patient.center_uid,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    if (isEmail) {
      await this.otpDeliveryService.sendEmailOtpFake(raw, otp);
    } else {
      await this.otpDeliveryService.sendSmsOtpFake(raw, otp);
    }

    const maskedDestination = isEmail
      ? this.maskEmail(raw)
      : this.maskPhone(raw);

    return plainToInstance(SendOtpResponseDto, {
      maskedDestination,
      channel: isEmail ? "email" : "sms",
      expiresInSeconds: 600,
      patientFirstName: patient.name.split(" ")[0] || patient.name,
      clinicName: patient.center.name,
      clinicPhone: patient.center.phone,
    });
  }

  async verifyOtp(dto: VerifyPatientOtpDto): Promise<{
    token: string;
    patient: PatientDetailsResponseDto;
  }> {
    const raw = dto.identifier.trim();
    const patient = await this.findPatientByIdentifier(raw, dto.centerUid);

    if (!patient) {
      throw new NotFoundException(
        "No patient record found for that email or phone number.",
      );
    }

    const key = this.otpKey(raw, patient.center_uid);
    const entry = this.otpStore.get(key);

    if (!entry || entry.expiresAt < Date.now() || entry.otp !== dto.otp) {
      throw new UnauthorizedException("Invalid or expired verification code.");
    }

    this.otpStore.delete(key);

    const payload: PatientTokenPayload = {
      patientUid: patient.uid,
      centerUid: patient.center_uid,
      organizationUid: patient.organization_uid,
      centralAccountUid: patient.central_account_uid,
      type: "PATIENT",
    };

    const secret = process.env.JWT_SECRET || "dev-patient-jwt-secret";
    const token = jwt.sign(payload, secret, { expiresIn: "2h" });

    const details = await this.getDetails(patient.uid, patient.center_uid);
    return { token, patient: details };
  }

  async getDetails(
    patientUid: string,
    centerUid: string,
  ): Promise<PatientDetailsResponseDto> {
    const patient = await this.prisma.patient.findFirst({
      where: { uid: patientUid, center_uid: centerUid },
      include: {
        center: true,
        addresses: {
          where: { status: "ACTIVE" },
          orderBy: [{ is_default: "desc" }, { created_at: "desc" }],
          take: 1,
        },
      },
    });

    if (!patient) {
      throw new NotFoundException("Patient record not found.");
    }

    const address = patient.addresses[0];
    const [firstName = "", ...rest] = patient.name.trim().split(/\s+/);
    const lastName = rest.join(" ");

    return plainToInstance(PatientDetailsResponseDto, {
      uid: patient.uid,
      legalName: patient.name,
      firstName,
      lastName,
      dob: patient.dob ? patient.dob.toISOString().slice(0, 10) : null,
      sexAtBirth: patient.gender ?? null,
      phone: patient.phone ?? null,
      email: patient.email ?? null,
      addressLine1: address?.address_line_1 ?? "",
      city: address?.city ?? "",
      state: address?.state ?? "",
      postalCode: address?.postal_code ?? "",
      countryCode: address?.country_code ?? "US",
      // TODO: Read currentState, contactMethods, and representative from DB once schema is added.
      currentState: address?.state ?? "TX",
      contactMethods: [
        "SMS",
        "Email",
        "Phone",
        "Voicemail",
        "Patient portal",
      ],
      representative: null,
      clinicName: patient.center.name,
      clinicSubtitle: patient.center.address ?? null,
      clinicPhone: patient.center.phone ?? null,
    });
  }

  async updateDetails(
    patientUid: string,
    centerUid: string,
    dto: UpdatePatientDetailsDto,
  ): Promise<PatientDetailsResponseDto> {
    const existing = await this.prisma.patient.findFirst({
      where: { uid: patientUid, center_uid: centerUid },
      include: {
        addresses: {
          where: { status: "ACTIVE" },
          orderBy: [{ is_default: "desc" }, { created_at: "desc" }],
          take: 1,
        },
      },
    });

    if (!existing) {
      throw new NotFoundException("Patient record not found.");
    }

    const fullName = [dto.firstName, dto.lastName]
      .filter((v) => v && v.trim().length > 0)
      .join(" ")
      .trim();

    if (dto.dob && Number.isNaN(Date.parse(dto.dob))) {
      throw new BadRequestException("Invalid date of birth");
    }

    await this.prisma.patient.update({
      where: { id: existing.id },
      data: {
        ...(fullName ? { name: fullName } : {}),
        ...(dto.dob ? { dob: new Date(dto.dob) } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email.trim() || null } : {}),
      },
    });

    const primaryAddress = existing.addresses[0];
    if (
      primaryAddress &&
      (dto.addressLine1 !== undefined ||
        dto.city !== undefined ||
        dto.state !== undefined ||
        dto.postalCode !== undefined ||
        dto.countryCode !== undefined)
    ) {
      await this.prisma.patient_address.update({
        where: { id: primaryAddress.id },
        data: {
          ...(dto.addressLine1 !== undefined
            ? { address_line_1: dto.addressLine1.trim() }
            : {}),
          ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
          ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
          ...(dto.postalCode !== undefined
            ? { postal_code: dto.postalCode.trim() }
            : {}),
          ...(dto.countryCode !== undefined
            ? { country_code: dto.countryCode.trim().toUpperCase() }
            : {}),
        },
      });
    }

    // TODO: Persist dto.currentState in patient/intake table once schema is finalized.
    // TODO: Persist dto.contactMethods in patient/intake table once schema is finalized.
    // TODO: Persist dto.representative in patient_representative table once schema is finalized.

    const updated = await this.getDetails(patientUid, centerUid);
    if (dto.currentState !== undefined) updated.currentState = dto.currentState;
    if (dto.contactMethods !== undefined) {
      updated.contactMethods = dto.contactMethods;
    }
    if (dto.representative !== undefined) {
      updated.representative = dto.representative
        ? {
            fullName: dto.representative.fullName ?? "",
            relationship: dto.representative.relationship ?? "Spouse",
            contact: dto.representative.contact ?? "",
            permissions: dto.representative.permissions ?? [],
          }
        : null;
    }
    return updated;
  }

  private async findPatientByIdentifier(identifier: string, centerUid?: string) {
    const isEmail = identifier.includes("@");
    const digits = identifier.replace(/\D/g, "");

    if (isEmail) {
      return this.prisma.patient.findFirst({
        where: {
          email: { equals: identifier, mode: "insensitive" },
          ...(centerUid ? { center_uid: centerUid } : {}),
          status: "ACTIVE",
        },
        include: { center: true },
      });
    }

    const candidates = await this.prisma.patient.findMany({
      where: {
        phone: { not: null },
        ...(centerUid ? { center_uid: centerUid } : {}),
        status: "ACTIVE",
      },
      include: { center: true },
    });

    return (
      candidates.find((p) => (p.phone ?? "").replace(/\D/g, "") === digits) ??
      null
    );
  }

  private otpKey(identifier: string, centerUid: string): string {
    const normalized = identifier.includes("@")
      ? identifier.toLowerCase()
      : identifier.replace(/\D/g, "");
    return `${centerUid}:${normalized}`;
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split("@");
    if (!local || !domain) return email;
    return `${local.slice(0, 2)}***@${domain}`;
  }

  private maskPhone(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 4) return "***";
    const last4 = digits.slice(-4);
    const area = digits.length >= 10 ? digits.slice(0, 3) : "***";
    return `(${area}) ***-${last4}`;
  }

  async getHealthForm(patientUid: string, centerUid: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { uid: patientUid, center_uid: centerUid },
    });
    if (!patient) {
      throw new NotFoundException("Patient record not found.");
    }

    // Look for an existing assigned/draft/submitted intake form for this patient.
    let submission = await this.prisma.form_submission.findFirst({
      where: { patient_uid: patientUid, center_uid: centerUid },
      include: {
        form: { include: { translations: true } },
        form_version: true,
      },
      orderBy: { last_activity_at: "desc" },
    });

    if (!submission) {
      const form = await this.prisma.form.findFirst({
        where: {
          status: "ACTIVE",
          category: { in: ["PATIENT_INTAKE", "CLINICAL_INTAKE"] },
          OR: [{ center_uid: centerUid }, { center_uid: null }],
        },
        include: {
          translations: true,
          versions: {
            where: { status: "PUBLISHED" },
            orderBy: { version_no: "desc" },
            take: 1,
          },
        },
        orderBy: { updated_at: "desc" },
      });

      const publishedVersion = form?.versions[0];
      if (!form || !publishedVersion) {
        return null;
      }

      // TODO: Link/create patient_program_enrollment record once that table is added to schema.
      submission = await this.prisma.form_submission.create({
        data: {
          central_account_uid: patient.central_account_uid,
          organization_uid: patient.organization_uid,
          center_uid: patient.center_uid,
          patient_uid: patient.uid,
          form_uid: form.uid,
          form_version_uid: publishedVersion.uid,
          locale: patient.language || "en",
          status: FormSubmissionStatus.DRAFT,
          completion_percent: 0,
          answers: {},
        },
        include: {
          form: { include: { translations: true } },
          form_version: true,
        },
      });
    }

    const locale = patient.language === "es" ? "es" : "en";
    const translation =
      submission.form.translations.find((t) => t.locale === locale) ??
      submission.form.translations[0];

    const snapshot = submission.form_version.schema_snapshot as {
      items?: unknown[];
      questions?: Array<Record<string, unknown>>;
    } | null;

    let items: unknown[] = [];
    if (Array.isArray(snapshot?.items)) {
      items = snapshot.items;
    } else if (Array.isArray(snapshot?.questions)) {
      items = [...snapshot.questions]
        .sort(
          (a, b) =>
            (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0),
        )
        .map((q) => {
          const translations = Array.isArray(q.translations)
            ? (q.translations as Array<{
                locale?: string;
                label?: string | null;
                help_text?: string | null;
              }>)
            : [];
          const enTr = translations.find((t) => t.locale === "en");
          const esTr = translations.find((t) => t.locale === "es");

          const rawOptions = Array.isArray(q.options)
            ? (q.options as Array<Record<string, unknown>>)
            : [];
          const options = rawOptions.map((opt) => {
            const optTr = Array.isArray(opt.translations)
              ? (opt.translations as Array<{
                  locale?: string;
                  label?: string | null;
                }>)
              : [];
            const optEn =
              optTr.find((t) => t.locale === "en")?.label ??
              (typeof opt.label === "string" ? opt.label : "") ??
              (typeof opt.value === "string" ? opt.value : "");
            const optEs =
              optTr.find((t) => t.locale === "es")?.label ?? optEn;
            return { en: optEn, es: optEs };
          });

          const rawRules = Array.isArray(q.screening_rules)
            ? (q.screening_rules as Array<{
                is_active?: boolean;
                action?: string;
                condition_expr?: string;
              }>)
            : [];
          const activeRule = rawRules.find((r) => r.is_active !== false);
          const settings =
            q.settings && typeof q.settings === "object"
              ? (q.settings as Record<string, unknown>)
              : {};

          return {
            id: String(q.uid ?? q.id ?? ""),
            type: String(q.type ?? "short_text").toLowerCase(),
            label: {
              en: enTr?.label ?? "",
              es: esTr?.label ?? enTr?.label ?? "",
            },
            helpText: {
              en: enTr?.help_text ?? "",
              es: esTr?.help_text ?? "",
            },
            required: Boolean(q.required),
            options: options.length > 0 ? options : undefined,
            settings,
            screeningCondition: activeRule?.condition_expr,
            screeningAction: String(activeRule?.action ?? "none").toLowerCase(),
            displayCondition: settings.displayCondition,
          };
        });
    } else if (Array.isArray(submission.form_version.schema_snapshot)) {
      items = submission.form_version.schema_snapshot as unknown[];
    }

    const answers =
      submission.answers &&
      typeof submission.answers === "object" &&
      !Array.isArray(submission.answers)
        ? (submission.answers as Record<string, string | string[]>)
        : {};

    return {
      submissionUid: submission.uid,
      formUid: submission.form_uid,
      formVersionUid: submission.form_version_uid,
      title: translation?.title || "Health questions",
      estimatedMinutes: submission.form_version.estimated_minutes ?? 4,
      status: submission.status,
      completionPercent: submission.completion_percent,
      items,
      answers,
      hasDraft:
        submission.status !== FormSubmissionStatus.SUBMITTED &&
        Object.keys(answers).length > 0,
      submittedAt: submission.submitted_at
        ? submission.submitted_at.toISOString()
        : null,
    };
  }

  async saveHealthFormDraft(
    patientUid: string,
    centerUid: string,
    dto: SaveHealthFormDraftDto,
  ) {
    const existing = await this.prisma.form_submission.findFirst({
      where: {
        uid: dto.submissionUid,
        patient_uid: patientUid,
        center_uid: centerUid,
      },
    });
    if (!existing) {
      throw new NotFoundException("Health form submission not found.");
    }

    const now = new Date();
    const completionPercent = dto.completionPercent ?? existing.completion_percent;

    // TODO: Mirror draft answers into patient_program_enrollment once table exists.
    const updated = await this.prisma.form_submission.update({
      where: { id: existing.id },
      data: {
        answers: dto.answers as Prisma.InputJsonValue,
        completion_percent: completionPercent,
        status:
          existing.status === FormSubmissionStatus.SUBMITTED
            ? FormSubmissionStatus.SUBMITTED
            : Object.keys(dto.answers).length > 0
              ? FormSubmissionStatus.IN_PROGRESS
              : FormSubmissionStatus.DRAFT,
        last_activity_at: now,
      },
    });

    return {
      submissionUid: updated.uid,
      status: updated.status,
      completionPercent: updated.completion_percent,
      savedAt: now.toISOString(),
    };
  }

  async submitHealthForm(
    patientUid: string,
    centerUid: string,
    dto: SubmitHealthFormDto,
  ) {
    const existing = await this.prisma.form_submission.findFirst({
      where: {
        uid: dto.submissionUid,
        patient_uid: patientUid,
        center_uid: centerUid,
      },
    });
    if (!existing) {
      throw new NotFoundException("Health form submission not found.");
    }

    const now = new Date();

    // TODO: Persist submitted health form into patient_program_enrollment once table exists.
    const updated = await this.prisma.form_submission.update({
      where: { id: existing.id },
      data: {
        answers: dto.answers as Prisma.InputJsonValue,
        completion_percent: 100,
        status: FormSubmissionStatus.SUBMITTED,
        last_activity_at: now,
        submitted_at: now,
      },
    });

    return {
      submissionUid: updated.uid,
      status: updated.status,
      submittedAt: now.toISOString(),
    };
  }
}
