import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash, randomBytes } from "crypto";
import {
  CreatedByUserType,
  InvitationStatus,
  NotificationChannel,
  NotificationDeliveryAttemptStatus,
  NotificationJobStatus,
  NotificationSourceType,
  NotificationStatus,
  Prisma,
  ProviderStatus,
  Status,
} from "../../../../prisma/generated/prisma/client";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { createUid, withUidRetry } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateProviderInvitationDto,
  ProviderInvitationListQueryDto,
} from "./dto/provider.dto";
import { EmailService } from "../../../common/notification/config/email/email.service";

const DEFAULT_INVITATION_EXPIRY_DAYS = 7;

export interface AdminActor {
  uid: string;
  type: "ADMIN" | "SUPER_ADMIN";
}

interface InvitationDataPayload {
  name: string;
  email?: string;
  whatsapp_number?: string;
}

const invitationSelect = {
  id: true,
  uid: true,
  central_account_uid: true,
  organization_uid: true,
  center_uid: true,
  provider_uid: true,
  engagement_uid: true,
  provider_group_uid: true,
  provider_group: {
    select: {
      uid: true,
      name: true,
      status: true,
    },
  },
  intended_npi: true,
  data: true,
  token_generation: true,
  status: true,
  expires_at: true,
  consumed_at: true,
  revoked_at: true,
  created_by: true,
  created_by_user_type: true,
  updated_by: true,
  updated_by_user_type: true,
  created_at: true,
  updated_at: true,
} satisfies Prisma.provider_invitationSelect;

const notificationInclude = {
  jobs: {
    orderBy: { created_at: "desc" as const },
  },
  delivery_attempts: {
    orderBy: { attempt_no: "asc" as const },
  },
} satisfies Prisma.notificationInclude;

@Injectable()
export class ProviderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  private generateTokenPair(): { rawToken: string; tokenHash: string } {
    const rawToken = randomBytes(32).toString("hex");
    return {
      rawToken,
      tokenHash: this.hashToken(rawToken),
    };
  }

  private buildRespondUrls(rawToken: string): {
    acceptUrl: string;
    rejectUrl: string;
  } {
    const baseUrl = (
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000"
    ).replace(/\/+$/, "");
    const encodedToken = encodeURIComponent(rawToken);
    return {
      acceptUrl: `${baseUrl}/provider-invitations/respond?token=${encodedToken}&accept=true`,
      rejectUrl: `${baseUrl}/provider-invitations/respond?token=${encodedToken}&accept=false`,
    };
  }

  private async sendInvitationEmailIfPresent(params: {
    email?: string;
    name: string;
    rawToken: string;
    expiresAt: Date;
    groupName?: string | null;
  }) {
    if (!params.email) return;
    const { acceptUrl, rejectUrl } = this.buildRespondUrls(params.rawToken);
    await this.emailService.sendProviderInvitationEmail({
      to: params.email,
      name: params.name,
      acceptUrl,
      rejectUrl,
      expiresAt: params.expiresAt,
      groupName: params.groupName,
    });
  }

  private getCreatedByUserType(actor: AdminActor): CreatedByUserType {
    return actor.type === "SUPER_ADMIN"
      ? CreatedByUserType.SUPER_ADMIN
      : CreatedByUserType.PLATFORM_ADMIN;
  }

  private buildInvitationData(
    dto: CreateProviderInvitationDto,
  ): InvitationDataPayload {
    const name = dto.name?.trim();
    const email = dto.email?.trim().toLowerCase() || undefined;
    const whatsappNumber =
      dto.whatsapp_number?.replace(/[\s()-]/g, "").trim() || undefined;

    if (!name) {
      throw new BadRequestException("name is required");
    }
    if (!email && !whatsappNumber) {
      throw new BadRequestException(
        "At least one of email or whatsapp_number is required",
      );
    }

    return {
      name,
      ...(email ? { email } : {}),
      ...(whatsappNumber ? { whatsapp_number: whatsappNumber } : {}),
    };
  }

  private buildChannelDescriptors(data: InvitationDataPayload) {
    const descriptors: Array<{
      channel: NotificationChannel;
      destination: string;
      provider: string;
      messageContent: Prisma.InputJsonValue;
    }> = [];

    if (data.email) {
      descriptors.push({
        channel: NotificationChannel.EMAIL,
        destination: data.email,
        provider: "EMAIL_SERVICE",
        messageContent: {
          subject: "Provider invitation",
          body: `Hello ${data.name}, complete your registration using the invitation link: [redacted]`,
        },
      });
    }

    if (data.whatsapp_number) {
      descriptors.push({
        channel: NotificationChannel.WHATSAPP,
        destination: data.whatsapp_number,
        provider: "WHATSAPP_SERVICE",
        messageContent: {
          template_name: "provider_invitation",
          language: "en",
          parameters: {
            provider_name: data.name,
            invitation_link: "[redacted]",
          },
        },
      });
    }

    return descriptors;
  }

  private async enqueueChannelNotifications(
    tx: Prisma.TransactionClient,
    params: {
      invitationUid: string;
      tokenGeneration: number;
      data: InvitationDataPayload;
      actor: AdminActor;
    },
  ) {
    const createdByUserType = this.getCreatedByUserType(params.actor);
    const descriptors = this.buildChannelDescriptors(params.data);
    const notifications = [];

    for (const descriptor of descriptors) {
      const notification = await withUidRetry(() =>
        tx.notification.create({
          data: {
            uid: createUid(),
            source_type: NotificationSourceType.PROVIDER_INVITATION,
            source_uid: params.invitationUid,
            source_version: params.tokenGeneration,
            type: "PROVIDER_INVITATION",
            channel: descriptor.channel,
            destination_snapshot: descriptor.destination,
            message_content: descriptor.messageContent,
            template_version: 1,
            status: NotificationStatus.QUEUED,
            created_by: params.actor.uid,
            created_by_user_type: createdByUserType,
          },
        }),
      );

      const job = await withUidRetry(() =>
        tx.notification_jobs.create({
          data: {
            uid: createUid(),
            notification_uid: notification.uid,
            status: NotificationJobStatus.PENDING,
            attempts: 0,
            max_attempts: 5,
            available_at: new Date(),
          },
        }),
      );

      const deliveryAttempt = await withUidRetry(() =>
        tx.notification_delivery_attempt.create({
          data: {
            uid: createUid(),
            notification_uid: notification.uid,
            attempt_no: 1,
            provider: descriptor.provider,
            provider_response: {
              queued: true,
              channel: descriptor.channel,
              status: "PROVIDER_NOT_CONFIGURED",
            },
            status: NotificationDeliveryAttemptStatus.QUEUED,
            created_by: params.actor.uid,
            created_by_user_type: createdByUserType,
          },
        }),
      );

      notifications.push({
        ...notification,
        jobs: [job],
        delivery_attempts: [deliveryAttempt],
      });
    }

    return notifications;
  }

  private async getNotificationsForInvitations(invitationUids: string[]) {
    if (invitationUids.length === 0) {
      return new Map<string, Array<Record<string, unknown>>>();
    }

    const notifications = await this.prisma.notification.findMany({
      where: {
        source_type: NotificationSourceType.PROVIDER_INVITATION,
        source_uid: { in: invitationUids },
      },
      include: notificationInclude,
      orderBy: { created_at: "desc" },
    });

    const grouped = new Map<string, Array<Record<string, unknown>>>();
    for (const notification of notifications) {
      if (!notification.source_uid) continue;
      const list = grouped.get(notification.source_uid) ?? [];
      list.push(notification as unknown as Record<string, unknown>);
      grouped.set(notification.source_uid, list);
    }
    return grouped;
  }

  private async ensureProviderAndMembership(
    tx: Prisma.TransactionClient,
    params: {
      data: InvitationDataPayload;
      intendedNpi: string | null;
      providerGroupUid: string | null;
      actor: AdminActor;
    },
  ): Promise<string> {
    const createdByUserType = this.getCreatedByUserType(params.actor);
    const identityCandidates: Array<{
      channel: NotificationChannel;
      normalized_identifier: string;
    }> = [];

    if (params.data.email) {
      identityCandidates.push({
        channel: NotificationChannel.EMAIL,
        normalized_identifier: params.data.email,
      });
    }
    if (params.data.whatsapp_number) {
      identityCandidates.push({
        channel: NotificationChannel.WHATSAPP,
        normalized_identifier: params.data.whatsapp_number,
      });
    }

    let providerUid: string | null = null;
    for (const candidate of identityCandidates) {
      const existingIdentity = await tx.provider_auth_identity.findUnique({
        where: {
          channel_normalized_identifier: {
            channel: candidate.channel,
            normalized_identifier: candidate.normalized_identifier,
          },
        },
        select: { provider_uid: true },
      });
      if (existingIdentity) {
        providerUid = existingIdentity.provider_uid;
        break;
      }
    }

    if (!providerUid) {
      const createdProvider = await withUidRetry(() =>
        tx.provider.create({
          data: {
            uid: createUid(),
            name: params.data.name,
            npi: params.intendedNpi,
            status: ProviderStatus.PENDING_VERIFICATION,
            created_by: params.actor.uid,
            created_by_user_type: createdByUserType,
          },
          select: { uid: true },
        }),
      );
      providerUid = createdProvider.uid;
    }

    const resolvedProviderUid = providerUid;

    for (const candidate of identityCandidates) {
      const existingIdentity = await tx.provider_auth_identity.findUnique({
        where: {
          channel_normalized_identifier: {
            channel: candidate.channel,
            normalized_identifier: candidate.normalized_identifier,
          },
        },
        select: { uid: true },
      });
      if (!existingIdentity) {
        await withUidRetry(() =>
          tx.provider_auth_identity.create({
            data: {
              uid: createUid(),
              provider_uid: resolvedProviderUid,
              channel: candidate.channel,
              normalized_identifier: candidate.normalized_identifier,
              status: Status.ACTIVE,
              created_by: params.actor.uid,
              created_by_user_type: createdByUserType,
            },
          }),
        );
      }
    }

    if (params.providerGroupUid) {
      const groupUid = params.providerGroupUid;
      const existingMembership = await tx.provider_group_membership.findFirst({
        where: {
          provider_group_uid: groupUid,
          provider_uid: resolvedProviderUid,
          status: Status.ACTIVE,
        },
        select: { uid: true },
      });
      if (!existingMembership) {
        await withUidRetry(() =>
          tx.provider_group_membership.create({
            data: {
              uid: createUid(),
              provider_group_uid: groupUid,
              provider_uid: resolvedProviderUid,
              status: Status.ACTIVE,
              effective_from: new Date(),
              created_by: params.actor.uid,
              created_by_user_type: createdByUserType,
            },
          }),
        );
      }
    }

    return resolvedProviderUid;
  }

  async createInvitation(dto: CreateProviderInvitationDto, actor: AdminActor) {
    const invitationData = this.buildInvitationData(dto);
    const { rawToken, tokenHash } = this.generateTokenPair();
    const expiryDays = dto.expires_in_days ?? DEFAULT_INVITATION_EXPIRY_DAYS;
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);
    const createdByUserType = this.getCreatedByUserType(actor);
    const providerGroupUid = dto.providerGroupUid?.trim() || null;
    const intendedNpi = dto.intended_npi?.trim() || null;

    const result = await this.prisma.$transaction(async (tx) => {
      if (providerGroupUid) {
        const providerGroup = await tx.provider_group.findUnique({
          where: { uid: providerGroupUid },
          select: { uid: true, status: true },
        });
        if (!providerGroup) {
          throw new NotFoundException("Provider group not found");
        }
        if (providerGroup.status !== Status.ACTIVE) {
          throw new BadRequestException("Provider group is not active");
        }
      }

      if (invitationData.email) {
        const existingPendingInvitation =
          await tx.provider_invitation.findFirst({
            where: {
              status: InvitationStatus.PENDING,
              data: {
                path: ["email"],
                equals: invitationData.email,
              },
            },
            select: { uid: true },
          });

        if (existingPendingInvitation) {
          throw new ConflictException(
            "This provider has already been invited.",
          );
        }
      }

      const providerUid = await this.ensureProviderAndMembership(tx, {
        data: invitationData,
        intendedNpi,
        providerGroupUid,
        actor,
      });

      const invitation = await withUidRetry(() =>
        tx.provider_invitation.create({
          data: {
            uid: createUid(),
            provider_uid: providerUid,
            provider_group_uid: providerGroupUid,
            intended_npi: intendedNpi,
            data: invitationData as unknown as Prisma.InputJsonValue,
            token_hash: tokenHash,
            token_generation: 1,
            status: InvitationStatus.PENDING,
            expires_at: expiresAt,
            created_by: actor.uid,
            created_by_user_type: createdByUserType,
          },
          select: invitationSelect,
        }),
      );

      const notifications = await this.enqueueChannelNotifications(tx, {
        invitationUid: invitation.uid,
        tokenGeneration: invitation.token_generation,
        data: invitationData,
        actor,
      });

      return {
        ...invitation,
        notifications,
      };
    });

    await this.sendInvitationEmailIfPresent({
      email: invitationData.email,
      name: invitationData.name,
      rawToken,
      expiresAt,
      groupName: result.provider_group?.name ?? null,
    });

    return result;
  }

  async listInvitations(query: ProviderInvitationListQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();

    let channelFilteredUids: string[] | undefined;
    if (query.channel) {
      const matchedNotifications = await this.prisma.notification.findMany({
        where: {
          source_type: NotificationSourceType.PROVIDER_INVITATION,
          channel: query.channel,
          source_uid: { not: null },
        },
        select: { source_uid: true },
        distinct: ["source_uid"],
      });
      channelFilteredUids = matchedNotifications
        .map((n) => n.source_uid)
        .filter((uid): uid is string => Boolean(uid));
    }

    const where: Prisma.provider_invitationWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(channelFilteredUids !== undefined
        ? { uid: { in: channelFilteredUids } }
        : {}),
      ...(search
        ? {
            OR: [
              { uid: { contains: search, mode: "insensitive" } },
              { intended_npi: { contains: search, mode: "insensitive" } },
              {
                data: {
                  path: ["name"],
                  string_contains: search,
                },
              },
              {
                data: {
                  path: ["email"],
                  string_contains: search,
                },
              },
              {
                data: {
                  path: ["whatsapp_number"],
                  string_contains: search,
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.provider_invitation.findMany({
        where,
        select: invitationSelect,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.provider_invitation.count({ where }),
    ]);

    const notificationsByUid = await this.getNotificationsForInvitations(
      items.map((item) => item.uid),
    );

    return {
      items: items.map((item) => ({
        ...item,
        notifications: notificationsByUid.get(item.uid) ?? [],
      })),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getInvitation(uid: string) {
    const invitation = await this.prisma.provider_invitation.findUnique({
      where: { uid },
      select: invitationSelect,
    });

    if (!invitation) {
      throw new NotFoundException("Provider invitation not found");
    }

    const notificationsByUid = await this.getNotificationsForInvitations([
      invitation.uid,
    ]);

    return {
      ...invitation,
      notifications: notificationsByUid.get(invitation.uid) ?? [],
    };
  }

  async resendInvitation(uid: string, actor: AdminActor) {
    const existing = await this.prisma.provider_invitation.findUnique({
      where: { uid },
      select: invitationSelect,
    });

    if (!existing) {
      throw new NotFoundException("Provider invitation not found");
    }
    if (existing.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("Only pending invitations can be resent");
    }

    const rawData =
      existing.data && typeof existing.data === "object"
        ? (existing.data as Record<string, unknown>)
        : {};
    const invitationData = this.buildInvitationData({
      name: typeof rawData.name === "string" ? rawData.name : "",
      email: typeof rawData.email === "string" ? rawData.email : undefined,
      whatsapp_number:
        typeof rawData.whatsapp_number === "string"
          ? rawData.whatsapp_number
          : undefined,
    });

    const { rawToken, tokenHash: newTokenHash } = this.generateTokenPair();
    const newExpiresAt = new Date(
      Date.now() + DEFAULT_INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );
    const updatedByUserType = this.getCreatedByUserType(actor);

    const result = await this.prisma.$transaction(async (tx) => {
      const previousNotifications = await tx.notification.findMany({
        where: {
          source_type: NotificationSourceType.PROVIDER_INVITATION,
          source_uid: existing.uid,
        },
        select: { uid: true },
      });
      const previousNotificationUids = previousNotifications.map((n) => n.uid);

      if (previousNotificationUids.length > 0) {
        await tx.notification_jobs.updateMany({
          where: {
            notification_uid: { in: previousNotificationUids },
            status: NotificationJobStatus.PENDING,
          },
          data: { status: NotificationJobStatus.CANCELLED },
        });
      }

      const updatedInvitation = await tx.provider_invitation.update({
        where: { uid: existing.uid },
        data: {
          token_hash: newTokenHash,
          token_generation: { increment: 1 },
          expires_at: newExpiresAt,
          updated_by: actor.uid,
          updated_by_user_type: updatedByUserType,
        },
        select: invitationSelect,
      });

      const notifications = await this.enqueueChannelNotifications(tx, {
        invitationUid: updatedInvitation.uid,
        tokenGeneration: updatedInvitation.token_generation,
        data: invitationData,
        actor,
      });

      return {
        ...updatedInvitation,
        notifications,
      };
    });

    await this.sendInvitationEmailIfPresent({
      email: invitationData.email,
      name: invitationData.name,
      rawToken,
      expiresAt: newExpiresAt,
      groupName: result.provider_group?.name ?? null,
    });

    return result;
  }

  async revokeInvitation(uid: string, actor: AdminActor) {
    const existing = await this.prisma.provider_invitation.findUnique({
      where: { uid },
      select: invitationSelect,
    });

    if (!existing) {
      throw new NotFoundException("Provider invitation not found");
    }
    if (existing.status !== InvitationStatus.PENDING) {
      throw new BadRequestException("Only pending invitations can be revoked");
    }

    const updatedByUserType = this.getCreatedByUserType(actor);

    return this.prisma.$transaction(async (tx) => {
      const notifications = await tx.notification.findMany({
        where: {
          source_type: NotificationSourceType.PROVIDER_INVITATION,
          source_uid: existing.uid,
        },
        select: { uid: true },
      });
      const notificationUids = notifications.map((n) => n.uid);

      if (notificationUids.length > 0) {
        await tx.notification_jobs.updateMany({
          where: {
            notification_uid: { in: notificationUids },
            status: NotificationJobStatus.PENDING,
          },
          data: { status: NotificationJobStatus.CANCELLED },
        });

        await tx.notification.updateMany({
          where: {
            uid: { in: notificationUids },
            status: {
              in: [NotificationStatus.PENDING, NotificationStatus.QUEUED],
            },
          },
          data: {
            status: NotificationStatus.CANCELLED,
            updated_by: actor.uid,
            updated_by_user_type: updatedByUserType,
          },
        });
      }

      const revoked = await tx.provider_invitation.update({
        where: { uid: existing.uid },
        data: {
          status: InvitationStatus.REVOKED,
          revoked_at: new Date(),
          updated_by: actor.uid,
          updated_by_user_type: updatedByUserType,
        },
        select: invitationSelect,
      });

      const updatedNotifications = await tx.notification.findMany({
        where: {
          source_type: NotificationSourceType.PROVIDER_INVITATION,
          source_uid: revoked.uid,
        },
        include: notificationInclude,
        orderBy: { created_at: "desc" },
      });

      return {
        ...revoked,
        notifications: updatedNotifications,
      };
    });
  }

  async respondToInvitation(token: string, accept: boolean) {
    const trimmedToken = token?.trim();
    if (!trimmedToken) {
      throw new BadRequestException("Invitation token is required");
    }

    const tokenHash = this.hashToken(trimmedToken);
    const existing = await this.prisma.provider_invitation.findUnique({
      where: { token_hash: tokenHash },
      select: invitationSelect,
    });

    if (!existing) {
      throw new NotFoundException("Invalid or unknown invitation link");
    }

    if (existing.status !== InvitationStatus.PENDING) {
      throw new BadRequestException(
        `Invitation has already been ${existing.status.toLowerCase()}`,
      );
    }

    if (existing.consumed_at) {
      throw new BadRequestException("Invitation link has already been used");
    }

    const now = new Date();
    if (existing.expires_at && existing.expires_at <= now) {
      await this.prisma.provider_invitation.update({
        where: { uid: existing.uid },
        data: {
          status: InvitationStatus.EXPIRED,
          updated_by_user_type: CreatedByUserType.SYSTEM,
        },
      });
      throw new BadRequestException("Invitation link has expired");
    }

    return this.prisma.provider_invitation.update({
      where: { uid: existing.uid },
      data: {
        status: accept ? InvitationStatus.ACCEPTED : InvitationStatus.REVOKED,
        consumed_at: now,
        revoked_at: accept ? null : now,
        updated_by_user_type: CreatedByUserType.SYSTEM,
      },
      select: invitationSelect,
    });
  }
}
