import { api } from "./client";
import type { PaginationMeta } from "@/components/super-admin/ui/TablePagination";

export type AccountStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
export type UpdatableAccountStatus = "ACTIVE" | "INACTIVE";
export type CreatorType =
  "SYSTEM" | "PLATFORM_ADMIN" | "SUPER_ADMIN" | "ORGANIZATION_USER";

export type CentralAccount = {
  id: number;
  uid: string;
  owner_user_uid: string | null;
  owner_user: { uid: string; name: string; email: string } | null;
  name: string;
  status: AccountStatus;
  created_by: number | null;
  created_by_user_type: CreatorType | null;
  created_at: string;
  updated_at: string;
  _count: {
    organizations: number;
    centers: number;
    users: number;
  };
};

export type CentralAccountSummary = {
  accounts: number;
  active: number;
  organizations: number;
  users: number;
};

export type CentralAccountListResponse = {
  items: CentralAccount[];
  meta: PaginationMeta;
  summary: CentralAccountSummary;
};

export type CentralAccountListParams = {
  page: number;
  limit: number;
  search?: string;
  status?: AccountStatus;
};

export async function getCentralAccounts(
  params: CentralAccountListParams,
  signal?: AbortSignal,
): Promise<CentralAccountListResponse> {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) searchParams.set("search", trimmedSearch);
  if (params.status) searchParams.set("status", params.status);

  const response = await api.get<CentralAccountListResponse>(
    `/admin/central-accounts?${searchParams.toString()}`,
    { signal },
  );
  if (
    !response.success ||
    !response.data ||
    !Array.isArray(response.data.items)
  ) {
    throw new Error("The central account API returned an invalid response.");
  }
  return response.data;
}

export async function updateCentralAccountStatus(
  uid: string,
  status: UpdatableAccountStatus,
): Promise<CentralAccount> {
  const response = await api.patch<CentralAccount>(
    `/admin/central-accounts/${encodeURIComponent(uid)}/status`,
    { status },
  );
  if (!response.success || !response.data) {
    throw new Error(
      response.message || "Failed to update central account status.",
    );
  }
  return response.data;
}
