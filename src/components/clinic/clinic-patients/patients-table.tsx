"use client";

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import type { PatientRow, PatientStatus } from "./types";

const statusStyles: Record<
  PatientStatus,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  INACTIVE: {
    label: "Inactive",
    className: "bg-panel text-muted border-border-soft",
  },
  PENDING: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  SUSPENDED: {
    label: "Suspended",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

const genderStyles: Record<string, { label: string; className: string }> = {
  MALE: {
    label: "Male",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  FEMALE: {
    label: "Female",
    className: "bg-pink-50 text-pink-700 border-pink-200",
  },
  OTHER: {
    label: "Other",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

type PatientsTableProps = {
  rows: PatientRow[];
  isLoading: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onRowClick?: (patient: PatientRow) => void;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${month}/${day}/${year}`;
}

export default function PatientsTable({
  rows,
  isLoading,
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  onRowClick,
}: PatientsTableProps) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="overflow-hidden rounded-lg border border-border-soft bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-170 border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-soft bg-panel/60 text-muted">
              <th className="px-4 py-3 font-semibold">Patient</th>
              <th className="px-4 py-3 font-semibold">Date of birth</th>
              <th className="px-4 py-3 font-semibold">Gender</th>
              <th className="px-4 py-3 font-semibold">Location</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Date added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-soft">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td colSpan={6} className="px-4 py-4">
                    <div className="h-4 w-full rounded bg-panel" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-xs text-muted"
                >
                  No patient records match the current search or filters.
                </td>
              </tr>
            ) : (
              rows.map((patient) => {
                const badge = statusStyles[patient.status];
                const genderBadge = patient.gender
                  ? genderStyles[patient.gender]
                  : null;
                return (
                  <tr
                    key={patient.id}
                    onClick={() => onRowClick?.(patient)}
                    className={`transition-colors hover:bg-panel/50 ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{patient.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {patient.phone || patient.email || "No contact details"}
                      </p>
                      {patient.phone && patient.email && (
                        <p className="mt-0.5 text-[11px] text-muted">
                          {patient.email}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-copy">
                      {formatDate(patient.dob)}
                    </td>
                    <td className="px-4 py-3.5">
                      {genderBadge ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${genderBadge.className}`}
                        >
                          {genderBadge.label}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-copy">
                      {[patient.city, patient.state]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {formatDate(patient.createdAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft bg-surface px-4 py-3 text-xs text-muted">
        <div className="flex items-center gap-3">
          <span>
            Showing <strong className="text-ink">{start}</strong>–
            <strong className="text-ink">{end}</strong> of{" "}
            <strong className="text-ink">{total}</strong>
          </span>

          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
              className="h-7 rounded border border-border bg-surface px-2 text-xs text-ink"
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1 || isLoading}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-surface px-2.5 font-medium text-copy hover:bg-panel disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconChevronLeft className="size-4" stroke={1.75} />
            Prev
          </button>
          <span className="px-2 font-medium text-ink">
            Page {page} of {Math.max(totalPages, 1)}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || isLoading}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-surface px-2.5 font-medium text-copy hover:bg-panel disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
            <IconChevronRight className="size-4" stroke={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
