export type IntakeFormStatus =
  | "DRAFT"
  | "SENT"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "EXPIRED";

export type IntakeQueueFilter =
  | "all"
  | "pending_review"
  | "awaiting_patient"
  | "completed";

export type IntakeFormRow = {
  id: string;
  patientId: string;
  patientName: string;
  patientDob: string;
  patientState: string;
  templateName: string;
  program: string;
  status: IntakeFormStatus;
  completionPercent: number;
  sentAt: string | null;
  submittedAt: string | null;
  assignedProvider: string | null;
  lastActivity: string;
};

export type IntakeFormCounts = {
  all: number;
  pendingReview: number;
  awaitingPatient: number;
  completed: number;
};

export type PaginatedIntakeFormsResponse = {
  data: IntakeFormRow[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: IntakeFormCounts;
  facets: {
    programs: string[];
    providers: string[];
    states: string[];
  };
};

export type IntakeFormsQueryParams = {
  page: number;
  limit: number;
  queue: IntakeQueueFilter;
  search: string;
  program: string;
  provider: string;
  state: string;
  sortBy: "lastActivity";
  sortOrder: "desc" | "asc";
};
