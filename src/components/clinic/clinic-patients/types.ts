export type PatientStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";

export type PatientRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  dob: string | null;
  gender: string | null;
  city: string | null;
  state: string | null;
  status: PatientStatus;
  createdAt: string;
};

export type PaginatedPatientsResponse = {
  data: PatientRow[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  facets: {
    genders: string[];
    states: string[];
  };
};

export type PatientSortBy = "name" | "createdAt" | "dob";

export type PatientsQueryParams = {
  page: number;
  limit: number;
  search: string;
  status: PatientStatus | "";
  gender: string;
  state: string;
  sortBy: PatientSortBy;
  sortOrder: "desc" | "asc";
};

export type PatientOption = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
};

export type MagicLinkChannel = "sms" | "email";
export type MagicLinkDestination =
  "refill_check_in" | "intake_forms" | "portal_home";
export type MagicLinkExpiry = "24h" | "72h" | "7d";

export type SendMagicLinkPayload = {
  patientId: string;
  channel: MagicLinkChannel;
  destination: MagicLinkDestination;
  expiresIn: MagicLinkExpiry;
};

export type SendMagicLinkResponse = {
  id: string;
  sentTo: string;
  expiresAt: string;
};

export type PatientLanguage = "en" | "es";

export type CreatePatientPayload = {
  name: string;
  dob?: string;
  state: string;
  gender?: string;
  phone?: string;
  email?: string;
  program: string;
  language: PatientLanguage;
  address: {
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: "US";
  };
};

export type CreatePatientResponse = {
  id: string;
  name: string;
};
