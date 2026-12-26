import { api } from "./client";

export type CreateClinicBasicsPayload = {
  clinicName: string;
  organizationName: string;
  identifier: string;
  website?: string;
  country?: string;
  timezone?: string;
  logoPath?: string;
  iconPath?: string;
  logoFileUid?: string;
  iconFileUid?: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
};

export type CreateClinicBasicsResponse = {
  centralAccountUid: string;
  organizationUid: string;
  centerUid: string;
  centerBrandingUid: string;
  organizationUserUid: string;
};

export async function createClinicBasics(
  payload: CreateClinicBasicsPayload,
): Promise<CreateClinicBasicsResponse> {
  const response = await api.post<CreateClinicBasicsResponse>(
    "/admin/clinics",
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to save clinic basics.");
  }
  return response.data;
}

export type CenterServiceType = "REVIEW_ONLY" | "REVIEW_AND_PRESCRIBE";
export type CenterServicePayerType = "CLINIC" | "PATIENT";
export type ProviderReviewMode = "CLINIC" | "NETWORK";
export type CenterServiceModelStatus =
  "DRAFT" | "PUBLISHED" | "RETIRED" | "ARCHIVED";

export type SaveClinicServiceModelPayload = {
  serviceType: CenterServiceType;
  payerType: CenterServicePayerType;
  providerReviewMode: ProviderReviewMode;
  autoDeclineEnabled: boolean;
};

export type SaveClinicServiceModelResponse = {
  uid: string;
  centralAccountUid: string;
  organizationUid: string;
  centerUid: string;
  versionNo: number;
  serviceType: CenterServiceType;
  payerType: CenterServicePayerType;
  providerReviewMode: ProviderReviewMode;
  autoDeclineEnabled: boolean;
  status: CenterServiceModelStatus;
};

export type CheckClinicIdentifierResponse = {
  identifier: string;
  available: boolean;
};

export async function checkClinicIdentifier(
  identifier: string,
  signal?: AbortSignal,
): Promise<CheckClinicIdentifierResponse> {
  const response = await api.get<CheckClinicIdentifierResponse>(
    `/admin/clinics/check-identity/${encodeURIComponent(identifier)}`,
    { signal },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to check clinic identifier.");
  }
  return response.data;
}

export async function saveClinicServiceModel(
  centerUid: string,
  payload: SaveClinicServiceModelPayload,
): Promise<SaveClinicServiceModelResponse> {
  const response = await api.patch<SaveClinicServiceModelResponse>(
    `/admin/clinics/${encodeURIComponent(centerUid)}/service-model`,
    payload,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to save clinic service model.");
  }
  return response.data;
}
