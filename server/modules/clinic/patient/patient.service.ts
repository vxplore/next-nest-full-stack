import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { CreatePatientDto } from "./dtos/req/create-patient.dto";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import {
  CreatedByUserType,
  NotificationChannel,
  NotificationDeliveryAttemptStatus,
  NotificationJobStatus,
  NotificationSourceType,
  NotificationStatus,
  Status,
} from "../../../../prisma/generated/prisma/enums";
import type { Prisma } from "../../../../prisma/generated/prisma/client";
import type { ListPatientsQueryDto } from "./dtos/req/list-patients-query.dto";

@Injectable()
export class ClinicPatientService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otpDeliveryService: OtpDeliveryService,
  ) {}

  async createPatient(
    createPatientDto: CreatePatientDto,
    clinicUser: NonNullable<ClinicRequest["clinicUser"]>,
  ) {
    const dob = createPatientDto.dob
      ? new Date(`${createPatientDto.dob}T00:00:00.000Z`)
      : null;
    if (dob) {
      const today = new Date();
      const todayUtc = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate(),
      );
      if (Number.isNaN(dob.getTime()) || dob.getTime() > todayUtc) {
        throw new BadRequestException("Date of birth cannot be in the future");
      }
    }
    // todo: Persist program and honor sendInvite after the patient invitation
    // delivery flow is implemented.
    const patient = await this.prisma.patient.create({
      data: {
        central_account_uid: clinicUser.centralAccountUid,
        organization_uid: clinicUser.organizationUid,
        center_uid: clinicUser.centerUid,
        name: createPatientDto.name.trim(),
        email: createPatientDto.email?.trim().toLowerCase() || null,
        phone: createPatientDto.phone?.trim() || null,
        dob,
        gender: createPatientDto.gender?.trim() || null,
        language: createPatientDto.language ?? null,
        created_by: clinicUser.uid,
        created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        addresses: {
          create: {
            central_account_uid: clinicUser.centralAccountUid,
            organization_uid: clinicUser.organizationUid,
            address_type: createPatientDto.address.addressType,
            address_line_1: createPatientDto.address.addressLine1.trim(),
            address_line_2:
              createPatientDto.address.addressLine2?.trim() || null,
            city: createPatientDto.address.city.trim(),
            state: createPatientDto.address.state?.trim() || null,
            postal_code: createPatientDto.address.postalCode?.trim() || null,
            country_code: createPatientDto.address.countryCode,
            is_default: createPatientDto.address.isDefault,
            created_by: clinicUser.uid,
            created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        },
      },
      select: {
        uid: true,
        name: true,
      },
    });

    return {
      id: patient.uid,
      name: patient.name,
    };
  }

  async findAll(
    query: ListPatientsQueryDto,
    clinicUser: NonNullable<ClinicRequest["clinicUser"]>,
  ) {
    const scope = {
      central_account_uid: clinicUser.centralAccountUid,
      organization_uid: clinicUser.organizationUid,
      center_uid: clinicUser.centerUid,
    };
    const where: Prisma.patientWhereInput = {
      ...scope,
      ...(query.status ? { status: query.status } : {}),
      ...(query.gender
        ? { gender: { equals: query.gender, mode: "insensitive" } }
        : {}),
      ...(query.state
        ? {
            addresses: {
              some: {
                ...scope,
                status: Status.ACTIVE,
                state: { equals: query.state, mode: "insensitive" },
              },
            },
          }
        : {}),
    };

    if (query.search) {
      const terms = query.search.split(/\s+/).filter(Boolean);
      const searchConditions: Prisma.patientWhereInput[] = [
        { name: { contains: query.search, mode: "insensitive" } },
        { email: { contains: query.search, mode: "insensitive" } },
        { phone: { contains: query.search, mode: "insensitive" } },
        { gender: { contains: query.search, mode: "insensitive" } },
        {
          addresses: {
            some: {
              ...scope,
              status: Status.ACTIVE,
              OR: [
                {
                  address_line_1: {
                    contains: query.search,
                    mode: "insensitive",
                  },
                },
                {
                  address_line_2: {
                    contains: query.search,
                    mode: "insensitive",
                  },
                },
                { city: { contains: query.search, mode: "insensitive" } },
                { state: { contains: query.search, mode: "insensitive" } },
                {
                  postal_code: {
                    contains: query.search,
                    mode: "insensitive",
                  },
                },
              ],
            },
          },
        },
      ];
      if (terms.length > 1) {
        searchConditions.push({
          AND: terms.map((term): Prisma.patientWhereInput => ({
            name: { contains: term, mode: "insensitive" },
          })),
        });
      }
      where.OR = searchConditions;
    }

    const orderBy: Prisma.patientOrderByWithRelationInput[] =
      query.sortBy === "name"
        ? [{ name: query.sortOrder }]
        : [
            {
              [query.sortBy === "dob" ? "dob" : "created_at"]: query.sortOrder,
            },
          ];
    orderBy.push({ uid: "asc" });

    const [total, genders, addresses] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where: { ...scope, gender: { not: null } },
        distinct: ["gender"],
        orderBy: { gender: "asc" },
        select: { gender: true },
      }),
      this.prisma.patient_address.findMany({
        where: { ...scope, status: Status.ACTIVE, state: { not: null } },
        distinct: ["state"],
        orderBy: { state: "asc" },
        select: { state: true },
      }),
    ]);

    const totalPages = Math.ceil(total / query.limit);
    const page = Math.min(query.page, Math.max(totalPages, 1));
    const patients = await this.prisma.patient.findMany({
      where,
      orderBy,
      skip: (page - 1) * query.limit,
      take: query.limit,
      select: {
        uid: true,
        name: true,
        email: true,
        phone: true,
        dob: true,
        gender: true,
        status: true,
        created_at: true,
        addresses: {
          where: { ...scope, status: Status.ACTIVE },
          orderBy: [{ is_default: "desc" }, { created_at: "desc" }],
          take: 1,
          select: { city: true, state: true },
        },
      },
    });

    return {
      data: patients.map((patient) => ({
        id: patient.uid,
        name: patient.name,
        email: patient.email,
        phone: patient.phone,
        dob: patient.dob?.toISOString().slice(0, 10) ?? null,
        gender: patient.gender,
        status: patient.status,
        city: patient.addresses[0]?.city ?? null,
        state: patient.addresses[0]?.state ?? null,
        createdAt: patient.created_at.toISOString(),
      })),
      meta: {
        page,
        limit: query.limit,
        total,
        totalPages,
      },
      facets: {
        genders: genders.flatMap((patient) => patient.gender ?? []),
        states: addresses.flatMap((address) => address.state ?? []),
      },
    };
  }

  async sendMagicLink(
    body: {
      patientId: string;
      channel: "sms" | "email";
      destination: string;
      expiresIn: string;
      sentTo?: string;
    },
    clinicUser: NonNullable<ClinicRequest["clinicUser"]>,
  ) {
    const patient = await this.prisma.patient.findFirst({
      where: {
        uid: body.patientId,
        center_uid: clinicUser.centerUid,
        organization_uid: clinicUser.organizationUid,
        central_account_uid: clinicUser.centralAccountUid,
      },
    });

    if (!patient) {
      throw new NotFoundException("Patient not found in this clinic.");
    }

    const destinationSnapshot =
      body.sentTo?.trim() ||
      (body.channel === "email" ? patient.email : patient.phone) ||
      "";

    if (!destinationSnapshot) {
      throw new BadRequestException(
        body.channel === "email"
          ? "Patient does not have an email address on file."
          : "Patient does not have a phone number on file.",
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const params = new URLSearchParams({
      centerUid: clinicUser.centerUid,
      patientUid: patient.uid,
      destination: body.destination,
      expiresIn: body.expiresIn,
    });
    const link = `${baseUrl}/patient/login?${params.toString()}`;

    const expiryMs =
      body.expiresIn === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : body.expiresIn === "72h"
          ? 72 * 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiryMs).toISOString();

    const channelEnum =
      body.channel === "email"
        ? NotificationChannel.EMAIL
        : NotificationChannel.SMS;

    const notif = await this.prisma.$transaction(async (tx) => {
      const createdNotification = await tx.notification.create({
        data: {
          central_account_uid: clinicUser.centralAccountUid,
          organization_uid: clinicUser.organizationUid,
          center_uid: clinicUser.centerUid,
          source_type: NotificationSourceType.INTAKE_INVITATION,
          source_uid: patient.uid,
          type: "PATIENT_MAGIC_LINK",
          channel: channelEnum,
          destination_snapshot: destinationSnapshot,
          message_content: {
            link,
            destination: body.destination,
            expiresIn: body.expiresIn,
            expiresAt,
            patientName: patient.name,
          },
          status: NotificationStatus.DELIVERED,
          created_by: clinicUser.uid,
          created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });

      await tx.notification_jobs.create({
        data: {
          central_account_uid: clinicUser.centralAccountUid,
          organization_uid: clinicUser.organizationUid,
          center_uid: clinicUser.centerUid,
          notification_uid: createdNotification.uid,
          status: NotificationJobStatus.COMPLETED,
          attempts: 1,
          completed_at: now,
        },
      });

      await tx.notification_delivery_attempt.create({
        data: {
          central_account_uid: clinicUser.centralAccountUid,
          organization_uid: clinicUser.organizationUid,
          center_uid: clinicUser.centerUid,
          notification_uid: createdNotification.uid,
          attempt_no: 1,
          provider: "FAKE_CONSOLE",
          status: NotificationDeliveryAttemptStatus.DELIVERED,
          provider_response: { mode: "fake", channel: body.channel },
          attempted_at: now,
          created_by: clinicUser.uid,
          created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });

      return createdNotification;
    });

    await this.otpDeliveryService.sendInvitationLinkFake(
      body.channel,
      destinationSnapshot,
      link,
    );

    return {
      id: notif.uid,
      sentTo: destinationSnapshot,
      expiresAt,
      link,
    };
  }
}
