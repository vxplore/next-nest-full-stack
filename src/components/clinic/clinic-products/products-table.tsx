"use client";

import type { ProductRow, ReadinessTone, StorefrontStatus } from "./types";

type ProductsTableProps = {
  rows: ProductRow[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onEdit: (productId: string) => void;
};

const storefrontStyles: Record<
  StorefrontStatus,
  { label: string; className: string }
> = {
  LIVE: {
    label: "Live",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  HIDDEN: {
    label: "Hidden",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  PENDING_APPROVAL: {
    label: "Pending approval",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  DRAFT: {
    label: "Draft",
    className: "bg-slate-50 text-slate-600 border-slate-200",
  },
};

const readinessStyles: Record<ReadinessTone, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function ProductsTable({
  rows,
  loading,
  error,
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onEdit,
}: ProductsTableProps) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50/70 text-left text-xs font-medium text-slate-600">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Medications</th>
              <th className="px-4 py-3">Plans</th>
              <th className="px-4 py-3">Storefront</th>
              <th className="px-4 py-3 text-right">Active patients</th>
              <th className="px-4 py-3">Readiness</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Loading products...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-rose-600"
                >
                  {error}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  No products match your current filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const sf = storefrontStyles[row.storefront];
                return (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-slate-900">
                        {row.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.categoryLabel}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top text-slate-600">
                      {row.medicationsSummary}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="text-slate-700">{row.plansSummary}</div>
                      <div className="text-xs text-slate-400">
                        {row.fromPriceLabel}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${sf.className}`}
                      >
                        {sf.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top tabular-nums text-slate-700">
                      {row.activePatients ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${readinessStyles[row.readinessTone]}`}
                      >
                        {row.readinessLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() => onEdit(row.id)}
                        aria-label={`Edit ${row.name}`}
                        className="h-8 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
        <span>
          {start} to {end} of {total} products
        </span>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline">
            Readiness checks pharmacy routing, licences, forms and margin
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="px-1.5 tabular-nums">
              {page} / {Math.max(totalPages, 1)}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => onPageChange(page + 1)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
