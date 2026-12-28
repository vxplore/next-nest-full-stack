import { api } from "./client";

export type CategoryStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";

export type ProgramStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type ProgramVersionStatus =
  "DRAFT" | "PUBLISHED" | "RETIRED" | "ARCHIVED";

export type CatalogueActorType =
  | "SYSTEM"
  | "PLATFORM_ADMIN"
  | "SUPER_ADMIN"
  | "ORGANIZATION_USER"
  | "PROVIDER"
  | "PATIENT";

export type ProgramCategoryOption = {
  uid: string;
  code: string;
  name: string;
  status: CategoryStatus;
};

export type ProgramCategoryItem = {
  id: number;
  uid: string;
  code: string;
  name: string;
  status: CategoryStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  createdByUserType: CatalogueActorType | null;
  updatedBy: string | null;
  updatedByUserType: CatalogueActorType | null;
  programCount: number;
};

export type CreateProgramCategoryPayload = {
  code: string;
  name: string;
  status: CategoryStatus;
};

export type UpdateProgramCategoryPayload =
  Partial<CreateProgramCategoryPayload>;

export type DeleteProgramCategoryResponse = {
  uid: string;
  name: string;
  status: CategoryStatus;
  deleted: boolean;
};

export type ProgramListItem = {
  id: number;
  uid: string;
  centralAccountUid: string | null;
  organizationUid: string | null;
  ownerType: "PLATFORM" | "ORGANIZATION";
  categoryUid: string;
  categoryCode: string;
  name: string;
  status: ProgramStatus;
  createdBy: string | null;
  createdByUserType: CatalogueActorType | null;
  updatedBy: string | null;
  updatedByUserType: CatalogueActorType | null;
  createdAt: string;
  updatedAt: string;
  category: string;
  latestVersion: number | null;
  latestVersionStatus: ProgramVersionStatus | null;
  activeCenters: number;
};

export type ListProgramsParams = {
  search?: string;
  status?: ProgramStatus;
};

export type ListProgramsResponse = {
  items: ProgramListItem[];
  total: number;
};

export type CreateProgramPayload = {
  name: string;
  programCategoryUid: string;
  status?: Extract<ProgramStatus, "DRAFT" | "ACTIVE">;
};

export type UpdateProgramPayload = Partial<CreateProgramPayload>;

export type UpdateProgramResponse = {
  uid: string;
  name: string;
  category: { uid: string; code: string; name: string };
  status: ProgramStatus;
  updatedAt: string;
};

export type UpdateProgramStatusResponse = {
  uid: string;
  name: string;
  status: ProgramStatus;
  updatedAt: string;
};

export type CreateProgramResponse = {
  uid: string;
  name: string;
  category: { uid: string; name: string };
  status: ProgramStatus;
  version: { uid: string; version_no: number; status: ProgramVersionStatus };
};

export async function getActiveProgramCategories(
  signal?: AbortSignal,
): Promise<ProgramCategoryOption[]> {
  const response = await api.get<ProgramCategoryOption[]>(
    "/admin/programs/categories",
    { signal },
  );
  if (!response.success || !Array.isArray(response.data)) {
    throw new Error("The program categories API returned an invalid response.");
  }
  return response.data;
}

export async function getAllProgramCategories(
  signal?: AbortSignal,
): Promise<ProgramCategoryItem[]> {
  const response = await api.get<ProgramCategoryItem[]>(
    "/admin/programs/categories/all",
    { signal },
  );
  if (!response.success || !Array.isArray(response.data)) {
    throw new Error("The program categories API returned an invalid response.");
  }
  return response.data;
}

export async function createProgramCategory(
  payload: CreateProgramCategoryPayload,
): Promise<ProgramCategoryOption> {
  const response = await api.post<ProgramCategoryOption>(
    "/admin/programs/categories",
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to create program category.");
  }
  return response.data;
}

export async function updateProgramCategory(
  uid: string,
  payload: UpdateProgramCategoryPayload,
): Promise<ProgramCategoryOption> {
  const response = await api.patch<ProgramCategoryOption>(
    `/admin/programs/categories/${encodeURIComponent(uid)}`,
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to update program category.");
  }
  return response.data;
}

export async function deleteProgramCategory(
  uid: string,
): Promise<DeleteProgramCategoryResponse> {
  const response = await api.delete<DeleteProgramCategoryResponse>(
    `/admin/programs/categories/${encodeURIComponent(uid)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(
      response.message || "Failed to deactivate program category.",
    );
  }
  return response.data;
}

export async function getPrograms(
  params: ListProgramsParams,
  signal?: AbortSignal,
): Promise<ListProgramsResponse> {
  const searchParams = new URLSearchParams();
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) searchParams.set("search", trimmedSearch);
  if (params.status) searchParams.set("status", params.status);

  const query = searchParams.toString();
  const response = await api.get<ListProgramsResponse>(
    `/admin/programs${query ? `?${query}` : ""}`,
    { signal },
  );
  if (
    !response.success ||
    !response.data ||
    !Array.isArray(response.data.items)
  ) {
    throw new Error("The programs API returned an invalid response.");
  }
  return response.data;
}

export async function createProgram(
  payload: CreateProgramPayload,
): Promise<CreateProgramResponse> {
  const response = await api.post<CreateProgramResponse>(
    "/admin/programs",
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to create program.");
  }
  return response.data;
}

export async function updateProgram(
  uid: string,
  payload: UpdateProgramPayload,
): Promise<UpdateProgramResponse> {
  const response = await api.patch<UpdateProgramResponse>(
    `/admin/programs/${encodeURIComponent(uid)}`,
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to update program.");
  }
  return response.data;
}

export async function updateProgramStatus(
  uid: string,
  status: ProgramStatus,
): Promise<UpdateProgramStatusResponse> {
  const response = await api.patch<UpdateProgramStatusResponse>(
    `/admin/programs/${encodeURIComponent(uid)}/status`,
    { status },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to update program status.");
  }
  return response.data;
}
