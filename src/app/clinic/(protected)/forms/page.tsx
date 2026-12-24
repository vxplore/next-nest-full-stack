"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type FormStatus = "Published" | "In review" | "Draft";
type TabKey = "patient_intakes" | "clinical_intakes" | "consents" | "submissions";

type IntakeTemplateRow = {
  id: string;
  name: string;
  locales: string;
  usedBy: string;
  questions: number;
  version: string;
  lastEdited: string;
  status: FormStatus;
};

const TABS: Array<{ key: TabKey; label: string; count: number }> = [
  { key: "patient_intakes", label: "Patient intakes", count: 6 },
  { key: "clinical_intakes", label: "Clinical intakes", count: 4 },
  { key: "consents", label: "Consents", count: 5 },
  { key: "submissions", label: "Submissions", count: 128 },
];

const INITIAL_ROWS: IntakeTemplateRow[] = [
  {
    id: "glp1",
    name: "GLP-1 weight loss intake",
    locales: "EN · ES",
    usedBy: "Semaglutide, Tirzepatide ×2",
    questions: 42,
    version: "v4",
    lastEdited: "11/02/2026 · InspirelyMD compliance",
    status: "Published",
  },
  {
    id: "peptide",
    name: "Peptide therapy intake",
    locales: "EN · ES",
    usedBy: "Sermorelin, NAD+",
    questions: 28,
    version: "v2",
    lastEdited: "09/30/2026 · Kelly Turner",
    status: "Published",
  },
  {
    id: "trt",
    name: "Men's health / TRT intake",
    locales: "EN · ES",
    usedBy: "Men's TRT Program",
    questions: 36,
    version: "v1",
    lastEdited: "11/18/2026 · Kelly Turner",
    status: "In review",
  },
  {
    id: "hair",
    name: "Hair loss intake",
    locales: "EN · ES",
    usedBy: "Hair Restore Topical",
    questions: 18,
    version: "v3",
    lastEdited: "08/04/2026 · Kelly Turner",
    status: "Published",
  },
  {
    id: "sexual",
    name: "Sexual health intake",
    locales: "EN · ES",
    usedBy: "Daily Tadalafil",
    questions: 22,
    version: "v2",
    lastEdited: "07/22/2026 · InspirelyMD compliance",
    status: "Published",
  },
  {
    id: "skin",
    name: "Skin care intake",
    locales: "EN · ES",
    usedBy: "—",
    questions: 16,
    version: "v1",
    lastEdited: "11/22/2026 · Kelly Turner",
    status: "Draft",
  },
];

const STATUS_STYLES: Record<FormStatus, string> = {
  Published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  "In review": "border-amber-200 bg-amber-50 text-amber-700",
  Draft: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function ClinicFormsPage({
  showPagination = false,
}: {
  showPagination?: boolean;
  }) {

  const navigate = useRouter();

  const [activeTab, setActiveTab] = useState<TabKey>("patient_intakes");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Any" | FormStatus>("Any");
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    return INITIAL_ROWS.filter((row) => {
      const matchesStatus = statusFilter === "Any" || row.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        row.name.toLowerCase().includes(q) ||
        row.usedBy.toLowerCase().includes(q) ||
        row.lastEdited.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = showPagination
    ? filtered.slice((page - 1) * pageSize, page * pageSize)
    : filtered;

  return (
    <div className="space-y-5 bg-white p-6 text-slate-900">
      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Section header + primary actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900">
            Patient intakes
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            First-visit questionnaires patients fill in before screening. Each product uses one intake.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
          >
            Start from template
          </button>
          <button
            type="button"
            className="h-9 rounded-md bg-slate-900 px-3.5 text-[13px] font-medium text-white hover:bg-slate-800"
            onClick={() => {
              navigate.push("/clinic/forms/builder");
            }}
          >
            + New form
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search forms"
            className="h-9 w-60 rounded-md border border-slate-300 bg-white px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
          <select
            aria-label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "Any" | FormStatus);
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

        <span className="text-[12px] text-slate-500">Spanish versions included</span>
      </div>

      {/* Table */}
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
            {visibleRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-slate-900">{row.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{row.locales}</div>
                </td>
                <td className="px-4 py-3.5 text-slate-600">{row.usedBy}</td>
                <td className="px-4 py-3.5 text-right text-slate-700 tabular-nums">
                  {row.questions}
                </td>
                <td className="px-4 py-3.5 text-slate-600">{row.version}</td>
                <td className="px-4 py-3.5 text-slate-600">{row.lastEdited}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[row.status]}`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    className="h-7 rounded-md border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 text-[12px] text-slate-500">
          <span>
            {filtered.length} {filtered.length === 1 ? "form" : "forms"}
          </span>

          {showPagination ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40"
              >
                Prev
              </button>
              <span className="tabular-nums text-slate-700">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-slate-300 px-2.5 py-1 text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : (
            <span>Forms by InspirelyMD compliance update automatically</span>
          )}
        </div>
      </div>
    </div>
  );
}
