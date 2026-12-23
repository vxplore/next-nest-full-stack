"use client";

import {
  Alert,
  Badge,
  Card,
  Group,
  Loader,
  Modal,
  Select,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconPlus, IconSearch, IconTag } from "@tabler/icons-react";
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

type ProgramCategory = { uid: string; code: string; name: string };
type ProgramCategoriesResponse = ProgramCategory[];
type CreateProgramResponse = { uid: string; name: string };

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
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [programName, setProgramName] = useState("");
  const [categoryUid, setCategoryUid] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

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

  useEffect(() => {
    if (!createModalOpen) return;

    const controller = new AbortController();
    api
      .get<ProgramCategoriesResponse>("/admin/programs/categories", {
        signal: controller.signal,
      })
      .then((response) => {
        if (!response.success || !Array.isArray(response.data)) {
          throw new Error("The categories API returned an invalid response.");
        }
        setCategories(response.data);
        setCategoryUid((current) => current ?? response.data?.[0]?.uid ?? null);
        setCategoriesLoaded(true);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setCategoriesLoaded(true);
        setCategoriesError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load program categories.",
        );
      });

    return () => controller.abort();
  }, [createModalOpen]);

  async function handleCreateProgram() {
    const trimmedName = programName.trim();
    if (!trimmedName || !categoryUid) {
      setCreateError("Enter a program name and select a category.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const response = await api.post<CreateProgramResponse>(
        "/admin/programs",
        {
          name: trimmedName,
          programCategoryUid: categoryUid,
        },
      );
      if (!response.success || !response.data?.uid) {
        throw new Error("The programs API returned an invalid response.");
      }

      setCreatedMessage(`Draft program “${response.data.name}” created.`);
      setCreateModalOpen(false);
      setProgramName("");
      setCategoryUid(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setCreateError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to create the program.",
      );
    } finally {
      setCreating(false);
    }
  }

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
        <Group>
          <Badge
            leftSection={<IconTag size={14} />}
            variant="light"
            color="blue"
          >
            Platform catalogue
          </Badge>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md bg-blue-6 px-3 py-2 text-sm font-medium text-white hover:bg-blue-7 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setCreateError(null);
              setCreatedMessage(null);
              setCreateModalOpen(true);
            }}
          >
            <IconPlus size={16} />
            Add program
          </button>
        </Group>
      </div>

      {createdMessage && (
        <Alert color="green" title="Program created">
          <Group justify="space-between" align="center">
            <Text size="sm">{createdMessage}</Text>
            <button
              type="button"
              className="rounded-md border border-green-6 px-3 py-1.5 text-sm font-medium text-green-8 hover:bg-green-0"
              onClick={() => setCreatedMessage(null)}
            >
              Dismiss
            </button>
          </Group>
        </Alert>
      )}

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

      <Modal
        opened={createModalOpen}
        onClose={() => {
          if (!creating) setCreateModalOpen(false);
        }}
        title="Add program"
        centered
        closeOnClickOutside={!creating}
        closeOnEscape={!creating}
      >
        <div className="space-y-4">
          <Text c="dimmed" size="sm">
            Create a platform-owned draft program and its initial draft version.
          </Text>

          {categoriesError && (
            <Alert color="red" title="Unable to load categories">
              {categoriesError}
            </Alert>
          )}

          {categoriesLoaded && !categoriesError && categories.length === 0 && (
            <Alert color="yellow" title="No active categories available">
              An active program category must be configured before a program can
              be created.
            </Alert>
          )}

          <TextInput
            label="Program name"
            placeholder="e.g. GLP-1 Weight Loss"
            value={programName}
            maxLength={150}
            required
            disabled={creating}
            onChange={(event) => setProgramName(event.currentTarget.value)}
          />
          <Select
            label="Category"
            placeholder={
              !categoriesLoaded ? "Loading categories..." : "Select a category"
            }
            data={categories.map((category) => ({
              value: category.uid,
              label: `${category.name} (${category.code})`,
            }))}
            value={categoryUid}
            searchable
            required
            disabled={!categoriesLoaded || categories.length === 0 || creating}
            onChange={setCategoryUid}
          />

          {createError && (
            <Alert color="red" title="Unable to create program">
              {createError}
            </Alert>
          )}

          <Group justify="flex-end">
            <button
              type="button"
              className="rounded-md border border-gray-4 px-3 py-2 text-sm font-medium text-gray-7 hover:bg-gray-0 disabled:opacity-60"
              disabled={creating}
              onClick={() => setCreateModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-md bg-blue-6 px-3 py-2 text-sm font-medium text-white hover:bg-blue-7 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                creating ||
                !categoriesLoaded ||
                categories.length === 0 ||
                !programName.trim() ||
                !categoryUid
              }
              onClick={handleCreateProgram}
            >
              {creating && <Loader size="xs" color="white" />}
              Create draft
            </button>
          </Group>
        </div>
      </Modal>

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
