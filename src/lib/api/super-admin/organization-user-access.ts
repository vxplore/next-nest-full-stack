import { api } from "./client";
import type { PaginationMeta } from "@/components/super-admin/ui/TablePagination";

export type AccessStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
export type OrganizationAccessRole =
  | "ORG_ADMIN"
  | "CENTER_MANAGER"
  | "PATHOLOGIST"
  | "LAB_TECHNICIAN"
  | "RECEPTIONIST"
  | "ACCOUNTANT"
  | "STAFF"
  | "VIEWER";

export type OrganizationUserAccessItem = {
  id: number;
  uid: string;
  user_uid: string;
  center_uid: string;
  organization_uid: string;
  central_account_uid: string;
  role: OrganizationAccessRole;
  status: AccessStatus;
  valid_from: string | null;
  valid_to: string | null;
  created_at: string;
  updated_at: string;
  user: {
    uid: string;
    name: string;
    email: string;
    type: "OWNER" | "ADMIN" | "STAFF";
  };
  center: {
    uid: string;
    name: string;
    code: string | null;
  };
};

export type OrganizationUserAccessListResponse = {
  items: OrganizationUserAccessItem[];
  meta: PaginationMeta;
};

export async function listOrganizationUserAccessesByOrganization(
  organizationUid: string,
  params: {
    page: number;
    limit: number;
    search?: string;
    role?: OrganizationAccessRole;
    status?: AccessStatus;
  },
  signal?: AbortSignal,
): Promise<OrganizationUserAccessListResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) query.set("search", trimmedSearch);
  if (params.role) query.set("role", params.role);
  if (params.status) query.set("status", params.status);

  const response = await api.get<OrganizationUserAccessListResponse>(
    `/admin/organization-users/accesses/by-organization/${encodeURIComponent(organizationUid)}?${query.toString()}`,
    { signal },
  );
  if (
    !response.success ||
    !response.data ||
    !Array.isArray(response.data.items)
  ) {
    throw new Error(
      response.message ||
        "The organization user accesses API returned an invalid response.",
    );
  }
  return response.data;
}
