import { ApiError } from "@/lib/api/super-admin/client";
import type {
  CategoryStatus,
  ProgramStatus,
  ProgramVersionStatus,
} from "@/lib/api/super-admin/catalogue";

export type CategoryStatusFilter = "ALL" | CategoryStatus;
export type ProgramStatusFilter = "ALL" | ProgramStatus;

export const DEFAULT_PAGE_SIZE = 10;

export const CATEGORY_CODE_PATTERN = /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/;

export const CATEGORY_STATUS_BADGE_COLORS: Record<CategoryStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

export const CATEGORY_STATUS_FILTER_OPTIONS: {
  value: CategoryStatusFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "PENDING", label: "Pending" },
  { value: "SUSPENDED", label: "Suspended" },
];

export const CATEGORY_FORM_STATUS_OPTIONS: {
  value: Extract<CategoryStatus, "ACTIVE" | "INACTIVE">;
  label: string;
}[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

export const PROGRAM_STATUS_BADGE_COLORS: Record<ProgramStatus, string> = {
  ACTIVE: "green",
  DRAFT: "yellow",
  INACTIVE: "gray",
  ARCHIVED: "red",
};

export const PROGRAM_VERSION_STATUS_COLORS: Record<
  ProgramVersionStatus,
  string
> = {
  PUBLISHED: "green",
  DRAFT: "yellow",
  RETIRED: "gray",
  ARCHIVED: "red",
};

export const PROGRAM_STATUS_FILTER_OPTIONS: {
  value: ProgramStatusFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Draft" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "ARCHIVED", label: "Archived" },
];

export const PROGRAM_FORM_STATUS_OPTIONS: {
  value: Extract<ProgramStatus, "DRAFT" | "ACTIVE">;
  label: string;
}[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
];

export const PROGRAM_ALL_STATUS_OPTIONS: {
  value: ProgramStatus;
  label: string;
}[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "ARCHIVED", label: "Archived" },
];

export function formatCatalogueDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
