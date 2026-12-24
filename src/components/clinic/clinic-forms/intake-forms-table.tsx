"use client";

import {
  IconChevronLeft,
  IconChevronRight,
  IconSend,
} from "@tabler/icons-react";
import type { IntakeFormRow, IntakeFormStatus } from "./types";

const statusStyles: Record<
  IntakeFormStatus,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "bg-panel text-muted border-border-soft",
  },
  SENT: {
    label: "Sent",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  IN_PROGRESS: {
    label: "In progress",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  UNDER_REVIEW: {
    label: "Under review",
    className: "bg-portal-accent-soft text-ink border-border-soft",
  },
  EXPIRED: {
    label: "Expired",
    className: "bg-danger/10 text-danger border-danger/30",
  },
};

type IntakeFormsTableProps = {
  rows: IntakeFormRow[];
  isLoading: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  resendingId: string | null;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onRowClick?: (form: IntakeFormRow) => void;
  onResendClick?: (form: IntakeFormRow) => void;
};

export default function IntakeFormsTable({
  rows,
  isLoading,
  page,
  limit,
  total,
  totalPages,
  resendingId,
  onPageChange,
  onLimitChange,
  onRowClick,
  onResendClick,
}: IntakeFormsTableProps) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="overflow-hidden rounded-lg border border-border-soft bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border-soft bg-panel/60 text-muted">
              <th className="px-4 py-3 font-semibold">Patient</th>
              <th className="px-4 py-3 font-semibold">Intake form</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Completion</th>
              <th className="px-4 py-3 font-semibold">Provider</th>
              <th className="px-4 py-3 font-semibold">Last activity</th>
              <th className="px-4 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-soft">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td colSpan={7} className="px-4 py-4">
                    <div className="h-4 w-full rounded bg-panel" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-xs text-muted"
                >
                  No intake forms match the current filters.
                </td>
              </tr>
            ) : (
              rows.map((form) => {
                const badge = statusStyles[form.status];
                const canResend =
                  form.status === "SENT" ||
                  form.status === "IN_PROGRESS" ||
                  form.status === "EXPIRED";

                return (
                  <tr
                    key={form.id}
                    onClick={() => onRowClick?.(form)}
                    className={`transition-colors hover:bg-panel/50 ${
                      onRowClick ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">
                        {form.patientName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {form.patientDob} · {form.patientState}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-copy">
                        {form.templateName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {form.program}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-panel">
                          <div
                            className="h-full rounded-full bg-ink transition-all"
                            style={{
                              width: `${Math.min(Math.max(form.completionPercent, 0), 100)}%`,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-copy">
                          {form.completionPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-copy">
                      {form.assignedProvider ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-muted">
                      {form.lastActivity}
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canResend && onResendClick ? (
                        <button
                          type="button"
                          disabled={resendingId === form.id}
                          onClick={() => onResendClick(form)}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-surface px-2.5 text-[11px] font-semibold text-copy hover:bg-panel disabled:opacity-50"
                        >
                          <IconSend className="size-3.5" stroke={1.75} />
                          {resendingId === form.id ? "Sending..." : "Resend"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted">—</span>
                      )}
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
              onChange={(e) => onLimitChange(Number(e.target.value))}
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
