export type PatientStage =
  | "ACTIVE_COURSE"
  | "VISIT_REQUIRED"
  | "APPROVED"
  | "SHIPPED"
  | "WAITING_ON_LABS"
  | "INACTIVE"
  | "REFILL_DUE";

export type PatientQueueFilter =
  "all" | "needs_action" | "refill_due_14d" | "forms_pending";

export type PatientRow = {
  id: string;
  name: string;
  dob: string;
  state: string;
  program: string;
  stage: PatientStage;
  nextRefill: string | null;
  provider: string | null;
  lastActivity: string;
};

export type PatientCounts = {
  all: number;
  needsAction: number;
  refillDue14d: number;
  formsPending: number;
};

export type PaginatedPatientsResponse = {
  data: PatientRow[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: PatientCounts;
  facets: {
    programs: string[];
    providers: string[];
    states: string[];
  };
};

export type PatientsQueryParams = {
  page: number;
  limit: number;
  queue: PatientQueueFilter;
  search: string;
  program: string;
  provider: string;
  state: string;
  sortBy: "lastActivity";
  sortOrder: "desc" | "asc";
};

export type PatientOption = {
  id: string;
  name: string;
  phone: string;
  email: string;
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
  firstName: string;
  lastName: string;
  dob: string;
  state: string;
  mobile: string;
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
