"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchProviderGroupById } from "@/lib/api/super-admin/provider-groups";
import type { ProviderGroupRow } from "./types";

// TODO: Replace static state coverage with live provider license counts from backend
const STATE_GRID: Array<Array<{ code: string; level?: "high" | "low" } | null>> = [
  [{ code: "AK" }, null, null, null, null, null, null, null, null, null, { code: "ME" }],
  [null, null, null, null, null, null, null, null, null, { code: "VT" }, { code: "NH" }],
  [{ code: "WA" }, { code: "ID" }, { code: "MT" }, { code: "ND" }, { code: "MN" }, { code: "IL" }, { code: "WI" }, { code: "MI" }, { code: "NY" }, { code: "RI" }, { code: "MA" }],
  [{ code: "OR" }, { code: "NV" }, { code: "WY" }, { code: "SD" }, { code: "IA" }, { code: "IN" }, { code: "OH" }, { code: "PA" }, { code: "NJ" }, { code: "CT" }, null],
  [{ code: "CA" }, { code: "UT" }, { code: "CO", level: "low" }, { code: "NE" }, { code: "MO", level: "low" }, { code: "KY" }, { code: "WV" }, { code: "VA" }, { code: "MD" }, { code: "DE" }, null],
  [null, null, { code: "AZ", level: "high" }, { code: "NM", level: "high" }, { code: "KS", level: "low" }, { code: "AR", level: "low" }, { code: "TN", level: "low" }, { code: "NC" }, { code: "SC" }, { code: "DC" }, null],
  [null, null, null, null, { code: "OK", level: "high" }, { code: "LA", level: "high" }, { code: "MS", level: "low" }, { code: "AL", level: "low" }, { code: "GA", level: "high" }, null, null],
  [{ code: "HI" }, null, null, null, { code: "TX", level: "high" }, null, null, null, null, { code: "FL", level: "high" }, null],
];

// TODO: Replace static routing rules with live group routing configuration
const STATIC_ROUTING_RULES = [
  { label: "Assignment", value: "Round-robin by state licence, then lowest queue" },
  { label: "Max per provider", value: "45 cases ready at once" },
  { label: "Overflow", value: "Gulf Coast Telehealth after 6 h waiting" },
  { label: "Refills", value: "Prefer the provider who approved last time" },
];

// TODO: Replace static clinics served with live center_provider_network data
const STATIC_CLINICS_SERVED = [
  { name: "Glow Wellness", ready: 21, avgWait: "2.1 h" },
  { name: "Lone Star Vitality", ready: 14, avgWait: "1.8 h" },
  { name: "Peak Form Men's Health", ready: 11, avgWait: "3.0 h" },
  { name: "Desert Bloom Aesthetics", ready: 8, avgWait: "2.6 h" },
  { name: "+ 8 more", ready: 9, avgWait: "—" },
];

export default function ProviderGroupDetailPage({ uid }: { uid: string }) {
  const [group, setGroup] = useState<ProviderGroupRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    fetchProviderGroupById(uid, controller.signal)
      .then(setGroup)
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load provider group.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [uid]);

  return (
    <div className="mx-auto space-y-5">
      <p className="text-red-500">Note: Static page</p>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <span>Platform admin</span>
            <span>›</span>
            <Link href="/super-admin/provider-groups" className="hover:text-slate-900">
              Provider groups
            </Link>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
              {loading ? "Loading…" : (group?.name ?? "Provider group")}
            </h1>
            {group && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  group.status === "ACTIVE"
                    ? "border-violet-200 bg-violet-50 text-violet-700"
                    : "border-slate-200 bg-slate-100 text-slate-600"
                }`}
              >
                {/* TODO: Replace with live group type/capability badge */}
                {group.status === "ACTIVE" ? "Network + AI" : "Inactive"}
              </span>
            )}
            {/* TODO: Replace with live medical director from group settings */}
            <span className="text-[12px] text-slate-500">
              Medical director: Dr. Elena Marsh, MD
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* TODO: Wire Edit routing modal */}
          <button
            type="button"
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
          >
            Edit routing
          </button>
          {/* TODO: Wire + Add provider modal */}
          <button
            type="button"
            className="h-9 rounded-md bg-slate-900 px-3.5 text-[12px] font-medium text-white hover:bg-slate-800"
          >
            + Add provider
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-[12px] text-rose-700">
          {error}
        </div>
      )}

      {/* TODO: Replace static KPI metrics with live aggregated counts */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500">Providers</div>
          <div className="mt-1 text-[24px] font-semibold text-slate-900">9</div>
          <div className="mt-1 text-[11px] text-slate-500">2 joining in December</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500">States covered</div>
          <div className="mt-1 text-[24px] font-semibold text-slate-900">14</div>
          <div className="mt-1 text-[11px] text-slate-500">3+ providers in 7 states</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500">Clinics served</div>
          <div className="mt-1 text-[24px] font-semibold text-slate-900">12</div>
          <div className="mt-1 text-[11px] text-slate-500">3 B2B · 9 B2C</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium text-slate-500">Queue load</div>
          <div className="mt-1 text-[24px] font-semibold text-slate-900">63 ready</div>
          <div className="mt-1 text-[11px] text-slate-500">Avg wait 2.4 h · SLA 24 h</div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,60fr)_minmax(0,40fr)]">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[13px] font-semibold text-slate-900">States covered</h2>
            <span className="text-[11px] text-slate-500">Providers licensed per state</span>
          </div>

          <div className="mt-4 space-y-1.5 overflow-x-auto">
            {STATE_GRID.map((row, rIdx) => (
              <div key={rIdx} className="flex gap-1.5">
                {row.map((cell, cIdx) =>
                  cell ? (
                    <div
                      key={cell.code}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded text-[11px] font-semibold ${
                        cell.level === "high"
                          ? "bg-emerald-800 text-white"
                          : cell.level === "low"
                            ? "bg-emerald-200 text-emerald-950"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {cell.code}
                    </div>
                  ) : (
                    <div key={`empty-${rIdx}-${cIdx}`} className="h-9 w-9 shrink-0" />
                  ),
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-800" />
              3+ providers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200" />
              1–2 providers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-slate-100" />
              Not covered
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Single-provider states (AL, MS, TN, MO) route overflow to Gulf Coast Telehealth.
          </p>
        </div>

        <div className="space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-[13px] font-semibold text-slate-900">Routing rules</h2>
            </div>
            <div className="divide-y divide-slate-200 px-5">
              {STATIC_ROUTING_RULES.map((rule) => (
                <div
                  key={rule.label}
                  className="flex items-center justify-between gap-4 py-3 text-[12px]"
                >
                  <span className="text-slate-500">{rule.label}</span>
                  <span className="text-right font-medium text-slate-900">
                    {rule.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-[13px] font-semibold text-slate-900">Clinics served</h2>
            </div>
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Clinic</th>
                  <th className="px-5 py-2.5 text-right">Ready</th>
                  <th className="px-5 py-2.5 text-right">Avg wait</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {STATIC_CLINICS_SERVED.map((clinic) => (
                  <tr key={clinic.name}>
                    <td className="px-5 py-2.5 font-medium text-slate-900">
                      {clinic.name}
                    </td>
                    <td className="px-5 py-2.5 text-right text-slate-700 tabular-nums">
                      {clinic.ready}
                    </td>
                    <td className="px-5 py-2.5 text-right text-slate-600 tabular-nums">
                      {clinic.avgWait}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
