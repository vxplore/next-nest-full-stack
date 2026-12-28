import { ApiError } from "@/lib/api/super-admin/client";
import type {
  MasterDataKind,
  MasterDataRecord,
  MasterDataStatus,
} from "@/lib/api/super-admin/master-data";

export type StatusFilter = "ALL" | MasterDataStatus;

export const DEFAULT_PAGE_SIZE = 10;

export const STATUS_BADGE_COLORS: Record<MasterDataStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

export const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "PENDING", label: "Pending" },
  { value: "SUSPENDED", label: "Suspended" },
];

export const FORM_STATUS_OPTIONS: {
  value: Extract<MasterDataStatus, "ACTIVE" | "INACTIVE">;
  label: string;
}[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

export const KIND_LABELS: Record<
  MasterDataKind,
  { singular: string; plural: string }
> = {
  qualification: { singular: "Qualification", plural: "Qualifications" },
  specialty: { singular: "Speciality", plural: "Specialities" },
};

export function formatMasterDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function getScopeLabel(record: MasterDataRecord): string {
  if (record.centerUid) return "Center";
  if (record.organizationUid) return "Organization";
  if (record.centralAccountUid) return "Central Account";
  return "Global";
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
