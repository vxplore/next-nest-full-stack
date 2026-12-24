"use client";

import { IconSearch, IconX } from "@tabler/icons-react";
import type { IntakeFormCounts, IntakeQueueFilter } from "./types";

type IntakeFormsToolbarProps = {
  counts: IntakeFormCounts;
  queue: IntakeQueueFilter;
  search: string;
  program: string;
  provider: string;
  state: string;
  programs: string[];
  providers: string[];
  states: string[];
  onQueueChange: (queue: IntakeQueueFilter) => void;
  onSearchChange: (value: string) => void;
  onProgramChange: (value: string) => void;
  onProviderChange: (value: string) => void;
  onStateChange: (value: string) => void;
};

export default function IntakeFormsToolbar({
  counts,
  queue,
  search,
  program,
  provider,
  state,
  programs,
  providers,
  states,
  onQueueChange,
  onSearchChange,
  onProgramChange,
  onProviderChange,
  onStateChange,
}: IntakeFormsToolbarProps) {
  const queues: Array<{
    key: IntakeQueueFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "All forms", count: counts.all },
    { key: "pending_review", label: "Pending review", count: counts.pendingReview },
    {
      key: "awaiting_patient",
      label: "Awaiting patient",
      count: counts.awaitingPatient,
    },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  const hasFilters = Boolean(search || program || provider || state);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border-soft pb-3">
        {queues.map((item) => {
          const active = queue === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onQueueChange(item.key)}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-portal-accent-soft font-semibold text-ink"
                  : "text-copy hover:bg-panel"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  active ? "bg-surface text-ink" : "bg-panel text-muted"
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[240px] flex-1">
          <IconSearch
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            stroke={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search patient, template, or ID..."
            className="h-9 w-full rounded-md border border-border bg-surface pr-8 pl-9 text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted hover:bg-panel hover:text-ink"
            >
              <IconX className="size-3.5" stroke={1.75} />
            </button>
          )}
        </div>

        <select
          value={program}
          onChange={(e) => onProgramChange(e.target.value)}
          aria-label="Filter by program"
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All programs</option>
          {programs.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={provider}
          onChange={(e) => onProviderChange(e.target.value)}
          aria-label="Filter by provider"
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All providers</option>
          {providers.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={state}
          onChange={(e) => onStateChange(e.target.value)}
          aria-label="Filter by state"
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-ink"
        >
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              onSearchChange("");
              onProgramChange("");
              onProviderChange("");
              onStateChange("");
            }}
            className="h-9 rounded-md border border-border-soft bg-panel/60 px-3 text-xs font-medium text-copy hover:bg-panel"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
