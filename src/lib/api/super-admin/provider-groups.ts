import type {
  CreateProviderGroupPayload,
  ProviderGroupListResponse,
  ProviderGroupQueryParams,
  ProviderGroupRow,
  UpdateProviderGroupPayload,
} from "@/components/super-admin/provider-groups/types";
import { api } from "../client";

const BASE = "/admin/provider-groups";

export async function fetchProviderGroups(
  params: ProviderGroupQueryParams,
  signal?: AbortSignal,
): Promise<ProviderGroupListResponse> {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    status: params.status,
  });
  if (params.search.trim()) {
    qs.set("search", params.search.trim());
  }

  const res = await api.get<ProviderGroupListResponse>(`${BASE}?${qs.toString()}`, {
    signal,
  });
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load provider groups.");
  }
  return res.data;
}

export async function fetchProviderGroupById(
  uid: string,
  signal?: AbortSignal,
): Promise<ProviderGroupRow> {
  const res = await api.get<ProviderGroupRow>(
    `${BASE}/${encodeURIComponent(uid)}`,
    { signal },
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load provider group.");
  }
  return res.data;
}

export async function createProviderGroup(
  payload: CreateProviderGroupPayload,
): Promise<ProviderGroupRow> {
  const res = await api.post<ProviderGroupRow>(BASE, payload);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to create provider group.");
  }
  return res.data;
}

export async function updateProviderGroup(
  uid: string,
  payload: UpdateProviderGroupPayload,
): Promise<ProviderGroupRow> {
  const res = await api.patch<ProviderGroupRow>(
    `${BASE}/${encodeURIComponent(uid)}`,
    payload,
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to update provider group.");
  }
  return res.data;
}

export async function deleteProviderGroup(uid: string): Promise<void> {
  const res = await api.delete<{ uid: string }>(
    `${BASE}/${encodeURIComponent(uid)}`,
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to delete provider group.");
  }
}
