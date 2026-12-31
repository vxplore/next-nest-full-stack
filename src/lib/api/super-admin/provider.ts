import type { PaginationMeta } from "@/components/super-admin/ui/TablePagination";
import { api } from "./client";

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export type NotificationChannel = "EMAIL" | "SMS" | "WHATSAPP";

export type ProviderInvitationData = {
  name?: string;
  email?: string;
  whatsapp_number?: string;
};

export type ProviderInvitationNotificationJob = {
  uid: string;
  notification_uid: string;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  available_at: string;
  completed_at: string | null;
};

export type ProviderInvitationDeliveryAttempt = {
  uid: string;
  notification_uid: string;
  attempt_no: number;
  provider: string;
  external_id: string | null;
  provider_response: Record<string, unknown> | null;
  status: string;
  attempted_at: string;
};

export type ProviderInvitationNotification = {
  uid: string;
  type: string;
  channel: NotificationChannel;
  destination_snapshot: string;
  message_content: Record<string, unknown>;
  template_version: number;
  status: string;
  jobs: ProviderInvitationNotificationJob[];
  delivery_attempts: ProviderInvitationDeliveryAttempt[];
  created_at: string;
};

export type ProviderInvitationGroup = {
  uid: string;
  name: string;
  status: string;
};

export type ProviderInvitation = {
  id: number;
  uid: string;
  provider_group_uid?: string | null;
  provider_group?: ProviderInvitationGroup | null;
  intended_npi: string | null;
  data: ProviderInvitationData;
  token_generation: number;
  status: InvitationStatus;
  expires_at: string | null;
  consumed_at: string | null;
  revoked_at: string | null;
  created_by: string | null;
  created_by_user_type: string | null;
  updated_by: string | null;
  updated_by_user_type: string | null;
  created_at: string;
  updated_at: string;
  notifications: ProviderInvitationNotification[];
};

export type ProviderInvitationListResponse = {
  items: ProviderInvitation[];
  meta: PaginationMeta;
};

export type ProviderInvitationListParams = {
  page: number;
  limit: number;
  search?: string;
  status?: InvitationStatus;
  channel?: NotificationChannel;
};

export type CreateProviderInvitationPayload = {
  providerGroupUid?: string | null;
  name: string;
  email?: string;
  whatsapp_number?: string;
  intended_npi?: string;
  expires_in_days?: number;
};

export async function getProviderInvitations(
  params: ProviderInvitationListParams,
  signal?: AbortSignal,
): Promise<ProviderInvitationListResponse> {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) searchParams.set("search", trimmedSearch);
  if (params.status) searchParams.set("status", params.status);
  if (params.channel) searchParams.set("channel", params.channel);

  const response = await api.get<ProviderInvitationListResponse>(
    `/admin/providers/invitations?${searchParams.toString()}`,
    { signal },
  );

  if (!response.data) {
    throw new Error("Invalid provider invitations response");
  }

  return response.data;
}

export async function createProviderInvitation(
  payload: CreateProviderInvitationPayload,
): Promise<ProviderInvitation> {
  const response = await api.post<ProviderInvitation>(
    "/admin/providers/invitations",
    payload,
  );

  if (!response.data) {
    throw new Error("Invalid create provider invitation response");
  }

  return response.data;
}

export async function resendProviderInvitation(
  uid: string,
): Promise<ProviderInvitation> {
  const response = await api.post<ProviderInvitation>(
    `/admin/providers/invitations/${encodeURIComponent(uid)}/resend`,
  );

  if (!response.data) {
    throw new Error("Invalid resend provider invitation response");
  }

  return response.data;
}

export async function revokeProviderInvitation(
  uid: string,
): Promise<ProviderInvitation> {
  const response = await api.patch<ProviderInvitation>(
    `/admin/providers/invitations/${encodeURIComponent(uid)}/revoke`,
    {},
  );

  if (!response.data) {
    throw new Error("Invalid revoke provider invitation response");
  }

  return response.data;
}
