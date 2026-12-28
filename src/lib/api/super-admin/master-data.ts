import { api } from "./client";
import type { PaginationMeta } from "@/components/super-admin/ui/TablePagination";

export type MasterDataKind = "qualification" | "specialty";

export type MasterDataStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";

export type MasterDataActorType =
  | "SYSTEM"
  | "PLATFORM_ADMIN"
  | "SUPER_ADMIN"
  | "ORGANIZATION_USER"
  | "PROVIDER"
  | "PATIENT";

export type MasterDataRecord = {
  id: number;
  uid: string;
  centralAccountUid: string | null;
  organizationUid: string | null;
  centerUid: string | null;
  name: string;
  status: MasterDataStatus;
  createdBy: string | null;
  createdByUserType: MasterDataActorType | null;
  updatedBy: string | null;
  updatedByUserType: MasterDataActorType | null;
  createdAt: string;
  updatedAt: string;
};

export type MasterQualificationRecord = MasterDataRecord & {
  abbreviation: string;
};

export type MasterSpecialtyRecord = MasterDataRecord;

export type MasterDataListParams = {
  page: number;
  limit: number;
  search?: string;
  status?: MasterDataStatus;
};

export type MasterDataListResponse<T> = {
  items: T[];
  meta: PaginationMeta;
};

export type MasterDataScopePayload = {
  centralAccountUid?: string | null;
  organizationUid?: string | null;
  centerUid?: string | null;
};

export type CreateMasterQualificationPayload = MasterDataScopePayload & {
  name: string;
  abbreviation: string;
  status?: MasterDataStatus;
};

export type UpdateMasterQualificationPayload =
  Partial<CreateMasterQualificationPayload>;

export type CreateMasterSpecialtyPayload = MasterDataScopePayload & {
  name: string;
  status?: MasterDataStatus;
};

export type UpdateMasterSpecialtyPayload =
  Partial<CreateMasterSpecialtyPayload>;

function buildListQuery(params: MasterDataListParams): string {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  });
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) searchParams.set("search", trimmedSearch);
  if (params.status) searchParams.set("status", params.status);
  return searchParams.toString();
}

export async function getMasterQualifications(
  params: MasterDataListParams,
  signal?: AbortSignal,
): Promise<MasterDataListResponse<MasterQualificationRecord>> {
  const response = await api.get<
    MasterDataListResponse<MasterQualificationRecord>
  >(`/admin/master-data/qualifications?${buildListQuery(params)}`, { signal });

  if (
    !response.success ||
    !response.data ||
    !Array.isArray(response.data.items)
  ) {
    throw new Error("The qualifications API returned an invalid response.");
  }
  return response.data;
}

export async function getMasterQualification(
  uid: string,
  signal?: AbortSignal,
): Promise<MasterQualificationRecord> {
  const response = await api.get<MasterQualificationRecord>(
    `/admin/master-data/qualifications/${encodeURIComponent(uid)}`,
    { signal },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to load qualification.");
  }
  return response.data;
}

export async function createMasterQualification(
  payload: CreateMasterQualificationPayload,
): Promise<MasterQualificationRecord> {
  const response = await api.post<MasterQualificationRecord>(
    "/admin/master-data/qualifications",
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to create qualification.");
  }
  return response.data;
}

export async function updateMasterQualification(
  uid: string,
  payload: UpdateMasterQualificationPayload,
): Promise<MasterQualificationRecord> {
  const response = await api.patch<MasterQualificationRecord>(
    `/admin/master-data/qualifications/${encodeURIComponent(uid)}`,
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to update qualification.");
  }
  return response.data;
}

export async function deleteMasterQualification(
  uid: string,
): Promise<MasterQualificationRecord> {
  const response = await api.delete<MasterQualificationRecord>(
    `/admin/master-data/qualifications/${encodeURIComponent(uid)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to deactivate qualification.");
  }
  return response.data;
}

export async function getMasterSpecialties(
  params: MasterDataListParams,
  signal?: AbortSignal,
): Promise<MasterDataListResponse<MasterSpecialtyRecord>> {
  const response = await api.get<MasterDataListResponse<MasterSpecialtyRecord>>(
    `/admin/master-data/specialties?${buildListQuery(params)}`,
    { signal },
  );

  if (
    !response.success ||
    !response.data ||
    !Array.isArray(response.data.items)
  ) {
    throw new Error("The specialties API returned an invalid response.");
  }
  return response.data;
}

export async function getMasterSpecialty(
  uid: string,
  signal?: AbortSignal,
): Promise<MasterSpecialtyRecord> {
  const response = await api.get<MasterSpecialtyRecord>(
    `/admin/master-data/specialties/${encodeURIComponent(uid)}`,
    { signal },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to load specialty.");
  }
  return response.data;
}

export async function createMasterSpecialty(
  payload: CreateMasterSpecialtyPayload,
): Promise<MasterSpecialtyRecord> {
  const response = await api.post<MasterSpecialtyRecord>(
    "/admin/master-data/specialties",
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to create specialty.");
  }
  return response.data;
}

export async function updateMasterSpecialty(
  uid: string,
  payload: UpdateMasterSpecialtyPayload,
): Promise<MasterSpecialtyRecord> {
  const response = await api.patch<MasterSpecialtyRecord>(
    `/admin/master-data/specialties/${encodeURIComponent(uid)}`,
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to update specialty.");
  }
  return response.data;
}

export async function deleteMasterSpecialty(
  uid: string,
): Promise<MasterSpecialtyRecord> {
  const response = await api.delete<MasterSpecialtyRecord>(
    `/admin/master-data/specialties/${encodeURIComponent(uid)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to deactivate specialty.");
  }
  return response.data;
}
