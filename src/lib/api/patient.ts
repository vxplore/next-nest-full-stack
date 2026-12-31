import { api } from "./client";

export type SendOtpPayload = {
  identifier: string;
  centerUid?: string;
};

export type SendOtpResponse = {
  maskedDestination: string;
  channel: "sms" | "email";
  expiresInSeconds: number;
  patientFirstName?: string;
  clinicName?: string;
  clinicPhone?: string;
};

export type VerifyOtpPayload = {
  identifier: string;
  otp: string;
  centerUid?: string;
};

export type PatientRepresentative = {
  fullName: string;
  relationship: string;
  contact: string;
  permissions: string[];
};

export type PatientDetails = {
  uid: string;
  legalName: string;
  firstName: string;
  lastName: string;
  dob: string | null;
  sexAtBirth: string | null;
  phone: string | null;
  email: string | null;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  currentState: string;
  contactMethods: string[];
  representative: PatientRepresentative | null;
  clinicName: string;
  clinicSubtitle: string | null;
  clinicPhone: string | null;
};

export type UpdatePatientDetailsPayload = {
  firstName?: string;
  lastName?: string;
  dob?: string;
  phone?: string;
  email?: string;
  addressLine1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string;
  currentState?: string;
  contactMethods?: string[];
  representative?: PatientRepresentative | null;
};

export type PatientContextResponse = {
  clinicName: string;
  clinicSubtitle: string | null;
  clinicPhone: string | null;
  patientFirstName?: string;
};

export async function fetchPatientContext(
  centerUid: string,
  patientUid?: string,
): Promise<PatientContextResponse> {
  const qs = new URLSearchParams({ centerUid });
  if (patientUid) qs.set("patientUid", patientUid);
  const res = await api.get<PatientContextResponse>(
    `/patient/context?${qs.toString()}`,
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load clinic information.");
  }
  return res.data;
}

export async function sendPatientOtp(
  payload: SendOtpPayload,
): Promise<SendOtpResponse> {
  const res = await api.post<SendOtpResponse>(
    "/patient/auth/send-otp",
    payload,
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to send verification code.");
  }
  return res.data;
}

export async function verifyPatientOtp(
  payload: VerifyOtpPayload,
): Promise<PatientDetails> {
  const res = await api.post<PatientDetails>(
    "/patient/auth/verify-otp",
    payload,
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Invalid verification code.");
  }
  return res.data;
}

export async function fetchPatientDetails(): Promise<PatientDetails> {
  const res = await api.get<PatientDetails>("/patient/details");
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load patient details.");
  }
  return res.data;
}

export async function updatePatientDetails(
  payload: UpdatePatientDetailsPayload,
): Promise<PatientDetails> {
  const res = await api.patch<PatientDetails>("/patient/details", payload);
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to save patient details.");
  }
  return res.data;
}
