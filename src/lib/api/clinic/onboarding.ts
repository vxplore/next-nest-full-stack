import { api } from "../client";

export type ClinicOnboardingPayload = {
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  organizationName: string;
  initialCenterName: string;
  initialCenterAddress?: string;
  initialCenterPhone?: string;
  initialCenterTimezone?: string;
  password: string;
  verificationToken: string;
};

export type ClinicOnboardingResponse = {
  uid: string;
  status: "PENDING";
  centralAccountUid: string;
  organizationUid: string;
  centerUid: string;
  ownerUserUid: string;
};

export type SendOnboardingOtpPayload = {
  email: string;
  phone: string;
};

export type SendOnboardingOtpResponse = {
  emailSent: boolean;
  phoneSent: boolean;
  expiresInSeconds: number;
};

export type VerifyOnboardingOtpPayload = {
  email: string;
  emailOtp: string;
  phone: string;
  phoneOtp: string;
};

export type VerifyOnboardingOtpResponse = {
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationToken: string;
};

export async function checkExisingUserForOrganization(
  email: string,
  phone: string,
): Promise<{ exists: boolean }> {
  const response = await api.get<{ exists: boolean }>(
    `/clinic/onboarding/owner/check?email=${encodeURIComponent(email.trim())}&phone=${encodeURIComponent(phone.trim())}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to check owner existence.");
  }
  return response.data;
}

export async function sendClinicOnboardingOtps(
  payload: SendOnboardingOtpPayload,
): Promise<SendOnboardingOtpResponse> {
  const response = await api.post<SendOnboardingOtpResponse>(
    "/clinic/onboarding/otp/send",
    {
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
    },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to send verification codes.");
  }
  return response.data;
}

export async function verifyClinicOnboardingOtps(
  payload: VerifyOnboardingOtpPayload,
): Promise<VerifyOnboardingOtpResponse> {
  const response = await api.post<VerifyOnboardingOtpResponse>(
    "/clinic/onboarding/otp/verify",
    {
      email: payload.email.trim().toLowerCase(),
      emailOtp: payload.emailOtp.trim(),
      phone: payload.phone.trim(),
      phoneOtp: payload.phoneOtp.trim(),
    },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to verify OTP codes.");
  }
  return response.data;
}

export async function submitClinicOnboarding(
  payload: ClinicOnboardingPayload,
): Promise<ClinicOnboardingResponse> {
  const response = await api.post<ClinicOnboardingResponse>(
    "/clinic/onboarding",
    {
      ...payload,
      ownerEmail: payload.ownerEmail.trim().toLowerCase(),
      ownerPhone: payload.ownerPhone.trim(),
    },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to submit onboarding.");
  }
  return response.data;
}
