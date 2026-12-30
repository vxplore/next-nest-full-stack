"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteForm,
  fetchForms,
  type FormsLibraryRow,
  type FormsTab,
} from "@/lib/api/clinic/forms";

type FormStatus = "Published" | "In review" | "Draft";
const TABS: Array<{
  key: FormsTab;
  label: string;
  countKey: keyof NonNullable<Awaited<ReturnType<typeof fetchForms>>["counts"]>;
}> = [
  {
    key: "patient_intakes",
    label: "Patient intakes",
    countKey: "patientIntakes",
  },
  {
    key: "clinical_intakes",
    label: "Clinical intakes",
    countKey: "clinicalIntakes",
  },
  { key: "consents", label: "Consents", countKey: "consents" },
  { key: "submissions", label: "Submissions", countKey: "submissions" },
];
const STATUS_STYLES: Record<FormStatus, string> = {
  Published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "In review": "border-amber-200 bg-amber-50 text-amber-700",
  Draft: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function ClinicFormsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FormsTab>("patient_intakes");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Any" | FormStatus>("Any");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<FormsLibraryRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const pageSize = 20;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchForms({
      tab: activeTab,
      search,
      status: statusFilter,
      page,
      limit: pageSize,
      signal: controller.signal,
    })
      .then((result) => {
        setRows(result.data);
        setCounts(result.counts);
        setTotal(result.meta.total);
        setTotalPages(Math.max(result.meta.totalPages, 1));
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error ? cause.message : "Unable to load forms.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [activeTab, search, statusFilter, page]);

  async function handleDeleteForm(form: FormsLibraryRow) {
    if (!window.confirm(`Delete “${form.title}”? This cannot be undone.`)) {
      return;
    }

    setDeletingId(form.id);
    setError("");
    try {
      await deleteForm(form.id);
      setRows((current) => current.filter((row) => row.id !== form.id));
      setTotal((current) => Math.max(0, current - 1));
      const countKey =
        form.category === "CLINICAL_INTAKE"
          ? "clinicalIntakes"
          : form.category === "CONSENT"
            ? "consents"
            : "patientIntakes";
      setCounts((current) => ({
        ...current,
        [countKey]: Math.max(0, (current[countKey] ?? 0) - 1),
      }));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to delete form.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCreateForm() {
    setError("");
    try {
      router.push(
        `/clinic/forms/new?category=${encodeURIComponent(
          activeTab === "clinical_intakes"
            ? "CLINICAL_INTAKE"
            : activeTab === "consents"
              ? "CONSENT"
              : "PATIENT_INTAKE",
        )}`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to create form.",
      );
    }
  }

  return (
    <div className="space-y-5 bg-white p-6 text-slate-900">
      <div className="flex items-center gap-1 border-b border-slate-200">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors ${activeTab === tab.key ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}
          >
            <span>{tab.label}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
              {counts[tab.countKey] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900">
            {TABS.find((tab) => tab.key === activeTab)?.label}
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Manage clinic forms and intake templates.
          </p>
        </div>
        <button
          type="button"
          disabled={activeTab === "submissions"}
          onClick={handleCreateForm}
          className="h-9 rounded-md bg-slate-900 px-3.5 text-[13px] font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + New form
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search forms"
            className="h-9 w-60 rounded-md border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
          <select
            aria-label="Status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as "Any" | FormStatus);
              setPage(1);
            }}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-800 focus:border-slate-500 focus:outline-none"
          >
            <option value="Any">Status Any</option>
            <option value="Published">Published</option>
            <option value="In review">In review</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
        <span className="text-[12px] text-slate-500">
          Spanish versions included
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-600">
              <th className="px-4 py-2.5">Form</th>
              <th className="px-4 py-2.5">Used by</th>
              <th className="px-4 py-2.5 text-right">Questions</th>
              <th className="px-4 py-2.5">Version</th>
              <th className="px-4 py-2.5">Last edited</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Loading forms…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  No forms found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">
                      {row.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {row.locales.join(" · ")}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {(() => {
                      const products =
                        (row as { usedByProducts?: string[] }).usedByProducts ??
                        (row.usedBy && row.usedBy !== "—"
                          ? row.usedBy.split(", ").filter(Boolean)
                          : []);
                      if (products.length === 0) return "—";
                      const visible = products.slice(0, 2);
                      const remaining = products.length - visible.length;
                      return (
                        <div className="inline-flex max-w-[260px] flex-wrap items-center gap-1">
                          <span className="truncate">
                            {visible.join(", ")}
                          </span>
                          {remaining > 0 && (
                            <span className="group relative inline-flex cursor-pointer items-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                              +{remaining}
                              <span className="pointer-events-none absolute left-0 top-full z-20 mt-1 hidden w-max max-w-xs rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-[11px] font-normal text-white shadow-lg group-hover:block">
                                {products.map((name) => (
                                  <span key={name} className="block py-0.5">
                                    {name}
                                  </span>
                                ))}
                              </span>
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-700 tabular-nums">
                    {row.questionsCount}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{row.version}</td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {row.lastEdited}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[row.status]}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/clinic/forms/${encodeURIComponent(row.id)}`,
                          )
                        }
                        className="h-7 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
                      >
                        Show
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() =>
                          router.push(
                            `/clinic/forms/${encodeURIComponent(row.id)}`,
                          )
                        }
                        className="h-7 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() => void handleDeleteForm(row)}
                        className="h-7 rounded-md border border-red-200 bg-white px-3 text-[12px] font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === row.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 text-[12px] text-slate-500">
          <span>
            {total} {total === 1 ? "form" : "forms"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="tabular-nums text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((value) => Math.min(totalPages, value + 1))
              }
              className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
