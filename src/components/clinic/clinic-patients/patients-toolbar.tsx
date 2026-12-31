"use client";

import { Button, Group, Select, TextInput } from "@mantine/core";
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
    <Group justify="space-between" align="flex-end" wrap="wrap" gap="sm">
      <Group gap="xs" wrap="wrap">
        <TextInput
          aria-label="Search patients by name, contact details, or address"
          leftSection={<IconSearch size={15} stroke={1.75} />}
          value={search}
          onChange={(e) => onSearchChange(e.currentTarget.value)}
          placeholder="Name, phone, email, city or ZIP"
          w={{ base: "100%", sm: 260 }}
          size="sm"
        />

        <Select
          aria-label="Filter by patient status"
          value={status}
          onChange={(val) => onStatusChange((val ?? "") as PatientStatus | "")}
          data={[
            { value: "", label: "Status: All" },
            ...statuses.map((s) => ({
              value: s.value,
              label: `Status: ${s.label}`,
            })),
          ]}
          size="sm"
          w={150}
        />

        <Select
          aria-label="Filter by gender"
          value={gender}
          onChange={(val) => onGenderChange(val ?? "")}
          data={[
            { value: "", label: "Gender: Any" },
            ...genders.map((g) => ({ value: g, label: `Gender: ${g}` })),
          ]}
          size="sm"
          w={150}
        />

        <Select
          aria-label="Filter by state"
          value={state}
          onChange={(val) => onStateChange(val ?? "")}
          data={[
            { value: "", label: "State: Any" },
            ...states.map((s) => ({ value: s, label: `State: ${s}` })),
          ]}
          size="sm"
          w={140}
        />

        {hasFilters && (
          <Button variant="subtle" size="sm" onClick={onClearFilters}>
            Clear
          </Button>
        )}
      </Group>

      <Group gap="xs">
        <Select
          aria-label="Sort by"
          value={sortBy}
          onChange={(val) => onSortByChange((val ?? "createdAt") as PatientSortBy)}
          data={[
            { value: "createdAt", label: "Sort: Date added" },
            { value: "name", label: "Sort: Name" },
            { value: "dob", label: "Sort: Date of birth" },
          ]}
          size="sm"
          w={170}
        />

        <Select
          aria-label="Sort order"
          value={sortOrder}
          onChange={(val) => onSortOrderChange((val ?? "desc") as "asc" | "desc")}
          data={[
            { value: "desc", label: sortDirectionLabels.descending },
            { value: "asc", label: sortDirectionLabels.ascending },
          ]}
          size="sm"
          w={160}
        />
      </Group>
    </Group>
  );
}
