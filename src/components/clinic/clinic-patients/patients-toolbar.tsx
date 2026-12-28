"use client";

import { IconSearch } from "@tabler/icons-react";
import type { PatientSortBy, PatientStatus } from "./types";

type PatientsToolbarProps = {
  search: string;
  status: PatientStatus | "";
  gender: string;
  state: string;
  sortBy: PatientSortBy;
  sortOrder: "asc" | "desc";
  genders: string[];
  states: string[];
  hasFilters: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: PatientStatus | "") => void;
  onGenderChange: (value: string) => void;
  onStateChange: (value: string) => void;
  onSortByChange: (value: PatientSortBy) => void;
  onSortOrderChange: (value: "asc" | "desc") => void;
  onClearFilters: () => void;
};

const statuses: { value: PatientStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "PENDING", label: "Pending" },
  { value: "SUSPENDED", label: "Suspended" },
];

export default function PatientsToolbar({
  search,
  status,
  gender,
  state,
  sortBy,
  sortOrder,
  genders,
  states,
  hasFilters,
  onSearchChange,
  onStatusChange,
  onGenderChange,
  onStateChange,
  onSortByChange,
  onSortOrderChange,
  onClearFilters,
}: PatientsToolbarProps) {
  const sortDirectionLabels =
    sortBy === "name"
      ? { ascending: "A–Z", descending: "Z–A" }
      : sortBy === "dob"
        ? { ascending: "Earliest birth date", descending: "Latest birth date" }
        : { ascending: "Oldest first", descending: "Newest first" };

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <label className="relative w-full sm:w-65">
          <span className="sr-only">
            Search patients by name, contact details, or address
          </span>
          <IconSearch
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            stroke={1.75}
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Name, phone, email, city or ZIP"
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-subtle focus:border-portal-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
          />
        </label>

        <select
          aria-label="Filter by patient status"
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value as PatientStatus | "")
          }
          className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-xs font-medium text-copy sm:flex-initial"
        >
          <option value="">Status: All</option>
          {statuses.map((item) => (
            <option key={item.value} value={item.value}>
              Status: {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by gender"
          value={gender}
          onChange={(event) => onGenderChange(event.target.value)}
          className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-xs font-medium text-copy sm:flex-initial"
        >
          <option value="">Gender: Any</option>
          {genders.map((item) => (
            <option key={item} value={item}>
              Gender: {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by state"
          value={state}
          onChange={(event) => onStateChange(event.target.value)}
          className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-xs font-medium text-copy sm:flex-initial"
        >
          <option value="">State: Any</option>
          {states.map((item) => (
            <option key={item} value={item}>
              State: {item}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-9 px-1 text-xs font-medium text-link hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <label className="inline-flex items-center gap-1.5">
          <span>Sort by</span>
          <select
            aria-label="Sort patients by"
            value={sortBy}
            onChange={(event) =>
              onSortByChange(event.target.value as PatientSortBy)
            }
            className="h-9 rounded-md border border-border bg-surface px-2.5 font-medium text-copy"
          >
            <option value="createdAt">Date added</option>
            <option value="name">Name</option>
            <option value="dob">Date of birth</option>
          </select>
        </label>
        <select
          aria-label="Sort direction"
          value={sortOrder}
          onChange={(event) =>
            onSortOrderChange(event.target.value as "asc" | "desc")
          }
          className="h-9 rounded-md border border-border bg-surface px-2.5 font-medium text-copy"
        >
          <option value="desc">{sortDirectionLabels.descending}</option>
          <option value="asc">{sortDirectionLabels.ascending}</option>
        </select>
      </div>
    </div>
  );
}
