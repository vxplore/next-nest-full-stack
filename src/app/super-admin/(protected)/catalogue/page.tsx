"use client";

import {
  Alert,
  Badge,
  Card,
  Group,
  Loader,
  Select,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconSearch, IconTag } from "@tabler/icons-react";
import { ApiError, api } from "@/lib/api/super-admin/client";
import { useEffect, useMemo, useState } from "react";

type ProgramStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
type ProgramVersionStatus = "DRAFT" | "PUBLISHED" | "RETIRED" | "ARCHIVED";
type ProgramListItem = {
  uid: string;
  name: string;
  category: string;
  status: ProgramStatus;
  latestVersion: number | null;
  latestVersionStatus: ProgramVersionStatus | null;
  activeCenters: number;
  createdAt: string;
};

type ProgramListResponse = {
  items: ProgramListItem[];
  total: number;
};

const statusLabels: Record<ProgramStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

const statusColors: Record<ProgramStatus, string> = {
  DRAFT: "yellow",
  ACTIVE: "green",
  INACTIVE: "gray",
  ARCHIVED: "dark",
};

function formatVersionStatus(status: ProgramVersionStatus | null) {
  if (!status) return "Not configured";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export default function CataloguePage() {
  const [programs, setPrograms] = useState<ProgramListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.set("search", trimmedSearch);
      if (statusFilter && statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }

      try {
        const response = await api.get<ProgramListResponse>(
          `/admin/programs${params.size ? `?${params.toString()}` : ""}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error("The programs API returned an invalid response.");
        }
        setPrograms(response.data.items);
        setTotal(response.data.total);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load programs.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, statusFilter, reloadKey]);

  const summary = useMemo(
    () => ({
      active: programs.filter((program) => program.status === "ACTIVE").length,
      drafts: programs.filter((program) => program.status === "DRAFT").length,
    }),
    [programs],
  );

  return (
    <div className="mx-auto w-full max-w-9xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Title order={2} size="h3">
            Programs
          </Title>
          <Text c="dimmed" size="sm" mt={4}>
            {loading
              ? "Loading programs..."
              : `${total.toLocaleString()} programs · ${summary.drafts} drafts`}
          </Text>
        </div>
        <Badge leftSection={<IconTag size={14} />} variant="light" color="blue">
          Platform catalogue
        </Badge>
      </div>

      {error && (
        <Alert color="red" title="Unable to load programs">
          <Group justify="space-between" align="center">
            <Text size="sm">{error}</Text>
            <button
              type="button"
              className="rounded-md border border-red-6 px-3 py-1.5 text-sm font-medium text-red-7 hover:bg-red-0"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </button>
          </Group>
        </Alert>
      )}

      <Card withBorder radius="md" p="lg">
        <Group justify="space-between" align="flex-end" mb="md">
          <div>
            <Title order={3} size="h5">
              Program catalogue
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              Platform-owned programs and their latest version status.
            </Text>
          </div>
          <Group align="flex-end">
            <TextInput
              aria-label="Search programs"
              placeholder="Search programs or categories"
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            <Select
              aria-label="Filter programs by status"
              data={[
                { value: "ALL", label: "All statuses" },
                { value: "DRAFT", label: "Draft" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
              value={statusFilter}
              allowDeselect={false}
              onChange={setStatusFilter}
            />
          </Group>
        </Group>

        <Table.ScrollContainer minWidth={900}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Program</Table.Th>
                <Table.Th>Category</Table.Th>
                <Table.Th>Latest version</Table.Th>
                <Table.Th>Clinics</Table.Th>
                <Table.Th>Status</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Group justify="center" py="lg">
                      <Loader size="sm" />
                      <Text c="dimmed" size="sm">
                        Loading programs...
                      </Text>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ) : error ? (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Text c="red" ta="center" py="lg">
                      Programs could not be loaded.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : programs.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Text c="dimmed" ta="center" py="lg">
                      {search.trim() || statusFilter !== "ALL"
                        ? "No programs match these filters."
                        : "No programs in the catalogue yet."}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                programs.map((program) => (
                  <Table.Tr key={program.uid}>
                    <Table.Td>
                      <Text fw={600}>{program.name}</Text>
                    </Table.Td>
                    <Table.Td>{program.category}</Table.Td>
                    <Table.Td>
                      {program.latestVersion === null
                        ? "—"
                        : `v${program.latestVersion} · ${formatVersionStatus(program.latestVersionStatus)}`}
                    </Table.Td>
                    <Table.Td>
                      {program.activeCenters.toLocaleString()}
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={statusColors[program.status]}
                        variant="light"
                      >
                        {statusLabels[program.status]}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>
    </div>
  );
}
