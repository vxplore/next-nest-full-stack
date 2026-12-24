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
