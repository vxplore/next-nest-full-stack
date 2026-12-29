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
import { toast } from "@/components/commons/toast-message";
import { ApiError, api } from "@/lib/api/super-admin/client";
import { useEffect, useState } from "react";
import SummaryCard from "@/components/super-admin/ui/SummaryCard";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";

type CenterStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
type CreatorType =
  "SYSTEM" | "PLATFORM_ADMIN" | "SUPER_ADMIN" | "ORGANIZATION_USER";
type StatusFilter = "ALL" | CenterStatus;

type CentralAccountSummary = {
  uid: string;
  owner_user_uid: string | null;
  name: string;
  status: CenterStatus;
};

type Center = {
  id: number;
  uid: string;
  central_account_uid: string;
  central_account?: CentralAccountSummary | null;
  organization_uid: string;
  organization?: { uid: string; name: string } | null;
  name: string;
  code: string | null;
  timezone: string;
  address: string | null;
  email: string;
  phone: string | null;
  status: CenterStatus;
  created_by: string | null;
  created_by_user_type: CreatorType | null;
  created_at: string;
  updated_at: string;
};

type CenterSummary = {
  centers: number;
  active: number;
  pending: number;
  centralAccounts: number;
};

type CenterListResponse = {
  items: Center[];
  meta: PaginationMeta;
  summary: CenterSummary;
};

const EMPTY_SUMMARY: CenterSummary = {
  centers: 0,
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

const statusColors: Record<CenterStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

function isCenterStatus(value: string | null): value is CenterStatus {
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

export default function CenterPage() {
  const [centers, setCenters] = useState<Center[]>([]);
  const [summary, setSummary] = useState<CenterSummary>(EMPTY_SUMMARY);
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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedCenter, setSelectedCenter] = useState<Center | null>(null);
  const [accessingCenterUid, setAccessingCenterUid] = useState<string | null>(
    null,
  );

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let keepLoading = false;

    async function loadCenters() {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const trimmedSearch = debouncedSearch.trim();
      if (trimmedSearch) params.set("search", trimmedSearch);
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      try {
        const response = await api.get<CenterListResponse>(
          `/admin/centers?${params.toString()}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error("The centers API returned an invalid response.");
        }

        const nextMeta = response.data.meta;
        if (nextMeta.total > 0 && page > nextMeta.totalPages) {
          keepLoading = true;
          setPage(nextMeta.totalPages);
          return;
        }

        setCenters(response.data.items);
        setMeta(nextMeta);
        setSummary(response.data.summary);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load centers.",
        );
      } finally {
        if (!controller.signal.aborted && !keepLoading) setLoading(false);
      }
    }

    void loadCenters();
    return () => controller.abort();
  }, [page, limit, debouncedSearch, statusFilter, reloadKey]);

  const hasFilters =
    debouncedSearch.trim().length > 0 || statusFilter !== "ALL";

  const clinicAccess = async (centerUid: string) => {
    if (accessingCenterUid) return;
    setAccessingCenterUid(centerUid);
    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "10",
        search: centerUid,
      });
      const response = await api.get<CenterListResponse>(
        `/admin/centers?${params.toString()}`,
      );
      if (
        !response.success ||
        !response.data ||
        !Array.isArray(response.data.items)
      ) {
        throw new Error("The centers API returned an invalid response.");
      }

      const center = response.data.items.find((item) => item.uid === centerUid);
      if (!center) throw new Error("Center not found.");
      // setSelectedCenter(center);
      console.log(center)
    } catch (requestError) {
      toast.error(
        requestError instanceof ApiError || requestError instanceof Error
          ? requestError.message
          : "Unable to access center details.",
      );
    } finally {
      setAccessingCenterUid(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-9xl">
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total centers"
          value={summary.centers}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Active centers"
          value={summary.active}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Pending centers"
          value={summary.pending}
          icon={<IconEye size={20} />}
        />
      </div>

      {error && (
        <Alert color="red" title="Unable to load centers" mb="md">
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
              All centers
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              {loading
                ? "Loading centers..."
                : error
                  ? "Centers unavailable"
                  : hasFilters
                    ? `${meta.total.toLocaleString()} of ${summary.centers.toLocaleString()} centers`
                    : `${meta.total.toLocaleString()} centers`}
            </Text>
          </div>
          <Group align="flex-end" wrap="wrap" className="w-full sm:w-auto">
            <TextInput
              label="Search"
              placeholder="Center, account, organization, or email"
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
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
                  value === "ALL" || isCenterStatus(value) ? value : "ALL",
                );
                setPage(1);
              }}
            />
          </Group>
        </Group>

        <Table.ScrollContainer minWidth={1200}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Center</Table.Th>
                <Table.Th>Central account</Table.Th>
                <Table.Th>Organization</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Contact</Table.Th>
                <Table.Th>Location</Table.Th>
                <Table.Th>Created</Table.Th>
                <Table.Th>Details</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="dimmed" ta="center" py="md">
                      Loading centers...
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : error ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="red" ta="center" py="md">
                      Centers could not be loaded.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : centers.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="dimmed" ta="center" py="md">
                      {hasFilters
                        ? "No centers match these filters."
                        : "No centers found."}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                centers.map((center) => (
                  <Table.Tr key={center.uid}>
                    <Table.Td>
                      <Text fw={600}>{center.name}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Text>
                        {center.central_account?.name ??
                          center.central_account_uid}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text>
                        {center.organization?.name ?? center.organization_uid}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={statusColors[center.status]}
                        variant="light"
                      >
                        {center.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{center.email}</Text>
                      <Text c="dimmed" size="xs">
                        {center.phone ?? "No phone"}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">
                        {center.address
                          ? (() => {
                              try {
                                const address = JSON.parse(center.address);
                                return (
                                  [address.city, address.state]
                                    .filter(Boolean)
                                    .join(", ") || "Not provided"
                                );
                              } catch {
                                return "Not provided";
                              }
                            })()
                          : "Not provided"}
                      </Text>

                      <Text c="dimmed" size="xs">
                        {center.timezone}
                      </Text>
                    </Table.Td>
                    <Table.Td>{formatDate(center.created_at)}</Table.Td>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        size="compact-sm"
                        leftSection={<IconEye size={15} />}
                        onClick={() => setSelectedCenter(center)}
                      >
                        View
                      </Button>
                      <Button
                        className="p-2! hover:cursor-pointer!"
                        loading={accessingCenterUid === center.uid}
                        disabled={
                          accessingCenterUid !== null &&
                          accessingCenterUid !== center.uid
                        }
                        onClick={() => clinicAccess(center.uid)}
                      >
                        Access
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
        opened={selectedCenter !== null}
        onClose={() => setSelectedCenter(null)}
        title={selectedCenter?.name}
        centered
      >
        {selectedCenter && (
          <Stack gap="sm">
            <Text c="dimmed" size="sm">
              Center and central account details
            </Text>
            <DetailRow
              label="Central account"
              value={
                selectedCenter.central_account?.name ??
                selectedCenter.central_account_uid
              }
            />
            <DetailRow
              label="Organization"
              value={
                selectedCenter.organization?.name ??
                selectedCenter.organization_uid
              }
            />
            <Divider />
            <DetailRow label="Email" value={selectedCenter.email} />
            <DetailRow
              label="Phone"
              value={selectedCenter.phone ?? "Not provided"}
            />
            <DetailRow
              label="Address"
              value={selectedCenter.address ?? "Not provided"}
            />
            <DetailRow label="Timezone" value={selectedCenter.timezone} />
            <DetailRow label="Code" value={selectedCenter.code ?? "None"} />
            <DetailRow label="Center status" value={selectedCenter.status} />
            <DetailRow
              label="Account status"
              value={selectedCenter.central_account?.status ?? "Unknown"}
            />
            <DetailRow
              label="Created by"
              value={
                selectedCenter.created_by_user_type
                  ? `${selectedCenter.created_by_user_type}${
                      selectedCenter.created_by === null
                        ? ""
                        : ` (${selectedCenter.created_by})`
                    }`
                  : "Unknown"
              }
            />
            <Divider />
            <DetailRow
              label="Created"
              value={formatDate(selectedCenter.created_at)}
            />
            <DetailRow
              label="Last updated"
              value={formatDate(selectedCenter.updated_at)}
            />
          </Stack>
        )}
      </Modal>
    </div>
  );
}
