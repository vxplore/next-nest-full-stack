"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Modal,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconBuilding,
  IconEye,
  IconSearch,
  IconUsers,
} from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { ApiError, api } from "@/lib/api/super-admin/client";
import { useEffect, useState } from "react";
import SummaryCard from "@/components/super-admin/ui/SummaryCard";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";

type OrganizationStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
type CreatorType =
  "SYSTEM" | "PLATFORM_ADMIN" | "SUPER_ADMIN" | "ORGANIZATION_USER";
type StatusFilter = "ALL" | OrganizationStatus;

type Organization = {
  id: number;
  uid: string;
  central_account_uid: string;
  name: string;
  status: OrganizationStatus;
  created_by: string | null;
  created_by_user_type: CreatorType | null;
  created_at: string;
  updated_at: string;
};

type OrganizationSummary = {
  organizations: number;
  active: number;
  pending: number;
  centralAccounts: number;
};

type OrganizationListResponse = {
  items: Organization[];
  meta: PaginationMeta;
  summary: OrganizationSummary;
};

const EMPTY_SUMMARY: OrganizationSummary = {
  organizations: 0,
  active: 0,
  pending: 0,
  centralAccounts: 0,
};

const DEFAULT_PAGE_SIZE = 10;

const statusOptions: { value: string; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING", label: "Pending" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

const statusColors: Record<OrganizationStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

function isOrganizationStatus(
  value: string | null,
): value is OrganizationStatus {
  return (
    value === "ACTIVE" ||
    value === "INACTIVE" ||
    value === "PENDING" ||
    value === "SUSPENDED"
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" align="flex-start" gap="xs">
      <Text c="dimmed" size="sm">
        {label}
      </Text>
      <Text className="max-w-[65%] break-all text-right" size="sm">
        {value}
      </Text>
    </Group>
  );
}

export default function OrganizationPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [summary, setSummary] = useState<OrganizationSummary>(EMPTY_SUMMARY);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [lastDebouncedSearch, setLastDebouncedSearch] =
    useState(debouncedSearch);
  const [centralAccountUid, setCentralAccountUid] = useState("");
  const [debouncedCentralAccountUid] = useDebouncedValue(
    centralAccountUid,
    300,
  );
  const [lastDebouncedCentralAccountUid, setLastDebouncedCentralAccountUid] =
    useState(debouncedCentralAccountUid);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedOrganization, setSelectedOrganization] =
    useState<Organization | null>(null);

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  if (lastDebouncedCentralAccountUid !== debouncedCentralAccountUid) {
    setLastDebouncedCentralAccountUid(debouncedCentralAccountUid);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let keepLoading = false;

    async function loadOrganizations() {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const trimmedSearch = debouncedSearch.trim();
      const trimmedCentralAccountUid = debouncedCentralAccountUid.trim();
      if (trimmedSearch) params.set("search", trimmedSearch);
      if (trimmedCentralAccountUid) {
        params.set("central_account_uid", trimmedCentralAccountUid);
      }
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      try {
        const response = await api.get<OrganizationListResponse>(
          `/admin/organizations?${params.toString()}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error(
            "The organizations API returned an invalid response.",
          );
        }

        const nextMeta = response.data.meta;
        if (nextMeta.total > 0 && page > nextMeta.totalPages) {
          keepLoading = true;
          setPage(nextMeta.totalPages);
          return;
        }

        setOrganizations(response.data.items);
        setMeta(nextMeta);
        setSummary(response.data.summary);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load organizations.",
        );
      } finally {
        if (!controller.signal.aborted && !keepLoading) setLoading(false);
      }
    }

    void loadOrganizations();
    return () => controller.abort();
  }, [
    page,
    limit,
    debouncedSearch,
    debouncedCentralAccountUid,
    statusFilter,
    reloadKey,
  ]);

  const hasFilters =
    debouncedSearch.trim().length > 0 ||
    debouncedCentralAccountUid.trim().length > 0 ||
    statusFilter !== "ALL";

  return (
    <div className="mx-auto w-full max-w-9xl">
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total organizations"
          value={summary.organizations}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Active organizations"
          value={summary.active}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Pending organizations"
          value={summary.pending}
          icon={<IconEye size={20} />}
        />
        <SummaryCard
          label="Central accounts"
          value={summary.centralAccounts}
          icon={<IconUsers size={20} />}
        />
      </div>

      {error && (
        <Alert color="red" title="Unable to load organizations" mb="md">
          <Group justify="space-between" align="center" wrap="wrap">
            <Text size="sm">{error}</Text>
            <Button
              color="red"
              variant="light"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </Button>
          </Group>
        </Alert>
      )}

      <Card withBorder radius="md" p={{ base: "sm", sm: "lg" }}>
        <Group justify="space-between" align="flex-end" mb="md" wrap="wrap">
          <div>
            <Title order={2} size="h4">
              All organizations
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              {loading
                ? "Loading organizations..."
                : error
                  ? "Organizations unavailable"
                  : hasFilters
                    ? `${meta.total.toLocaleString()} of ${summary.organizations.toLocaleString()} organizations`
                    : `${meta.total.toLocaleString()} organizations`}
            </Text>
          </div>
          <Group align="flex-end" wrap="wrap" className="w-full sm:w-auto">
            <TextInput
              label="Search"
              placeholder="Name, UID, or central account UID"
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className="w-full sm:w-auto"
            />
            <TextInput
              label="Central account UID"
              placeholder="Filter by account UID"
              value={centralAccountUid}
              onChange={(event) =>
                setCentralAccountUid(event.currentTarget.value)
              }
              className="w-full sm:w-auto"
            />
            <Select
              label="Status"
              className="w-full sm:w-auto"
              data={statusOptions}
              value={statusFilter}
              allowDeselect={false}
              onChange={(value) => {
                setStatusFilter(
                  value === "ALL" || isOrganizationStatus(value)
                    ? value
                    : "ALL",
                );
                setPage(1);
              }}
            />
          </Group>
        </Group>

        <Table.ScrollContainer minWidth={1100}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Organization</Table.Th>
                <Table.Th>Central account UID</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Created by</Table.Th>
                <Table.Th>Created</Table.Th>
                <Table.Th>Last updated</Table.Th>
                <Table.Th>Details</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Text c="dimmed" ta="center" py="md">
                      Loading organizations...
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : error ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Text c="red" ta="center" py="md">
                      Organizations could not be loaded.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : organizations.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Text c="dimmed" ta="center" py="md">
                      {hasFilters
                        ? "No organizations match these filters."
                        : "No organizations found."}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                organizations.map((organization) => (
                  <Table.Tr key={organization.uid}>
                    <Table.Td>
                      <Text fw={600}>{organization.name}</Text>
                      {/* <Text c="dimmed" size="xs">
                        {organization.uid}
                      </Text>
                      <Text c="dimmed" size="xs">
                        ID: {organization.id}
                      </Text> */}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" className="break-all">
                        {organization.central_account_uid}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={statusColors[organization.status]}
                        variant="light"
                      >
                        {organization.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">
                        {organization.created_by_user_type ?? "Unknown"}
                      </Text>
                      <Text c="dimmed" size="xs" className="break-all">
                        {organization.created_by ?? "Not recorded"}
                      </Text>
                    </Table.Td>
                    <Table.Td>{formatDate(organization.created_at)}</Table.Td>
                    <Table.Td>{formatDate(organization.updated_at)}</Table.Td>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        size="compact-sm"
                        leftSection={<IconEye size={15} />}
                        onClick={() => setSelectedOrganization(organization)}
                      >
                        View
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>

        <TablePagination
          page={page}
          limit={limit}
          total={meta.total}
          totalPages={meta.totalPages}
          loading={loading}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </Card>

      <Modal
        opened={selectedOrganization !== null}
        onClose={() => setSelectedOrganization(null)}
        title={selectedOrganization?.name}
        centered
      >
        {selectedOrganization && (
          <Stack gap="sm">
            <Text c="dimmed" size="sm">
              Organization details
            </Text>
            <DetailRow label="ID" value={String(selectedOrganization.id)} />
            <DetailRow
              label="Organization UID"
              value={selectedOrganization.uid}
            />
            <DetailRow label="Name" value={selectedOrganization.name} />
            <DetailRow
              label="Central account UID"
              value={selectedOrganization.central_account_uid}
            />
            <Group justify="space-between" align="center" gap="xs">
              <Text c="dimmed" size="sm">
                Status
              </Text>
              <Badge
                color={statusColors[selectedOrganization.status]}
                variant="light"
              >
                {selectedOrganization.status}
              </Badge>
            </Group>
            <Divider />
            <DetailRow
              label="Created by user type"
              value={selectedOrganization.created_by_user_type ?? "Unknown"}
            />
            <DetailRow
              label="Created by"
              value={selectedOrganization.created_by ?? "Not recorded"}
            />
            <Divider />
            <DetailRow
              label="Created at"
              value={formatDateTime(selectedOrganization.created_at)}
            />
            <DetailRow
              label="Last updated"
              value={formatDateTime(selectedOrganization.updated_at)}
            />
          </Stack>
        )}
      </Modal>
    </div>
  );
}
