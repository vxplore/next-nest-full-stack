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
  IconUser,
  IconUsers,
} from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { ApiError, api } from "@/lib/api/super-admin/client";
import { useEffect, useState } from "react";
import SummaryCard from "@/components/super-admin/ui/SummaryCard";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";
type AccountStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
type CreatorType =
  "SYSTEM" | "PLATFORM_ADMIN" | "SUPER_ADMIN" | "ORGANIZATION_USER";

type CentralAccount = {
  id: number;
  uid: string;
  owner_user_uid: string | null;
  owner_user: { uid: string; name: string; email: string } | null;
  name: string;
  status: AccountStatus;
  created_by: number | null;
  created_by_user_type: CreatorType | null;
  created_at: string;
  updated_at: string;
  _count: {
    organizations: number;
    centers: number;
    users: number;
  };
};

type StatusFilter = "ALL" | AccountStatus;

type CentralAccountSummary = {
  accounts: number;
  active: number;
  organizations: number;
  users: number;
};

type CentralAccountListResponse = {
  items: CentralAccount[];
  meta: PaginationMeta;
  summary: CentralAccountSummary;
};

const EMPTY_SUMMARY: CentralAccountSummary = {
  accounts: 0,
  active: 0,
  organizations: 0,
  users: 0,
};

const DEFAULT_PAGE_SIZE = 10;

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(value));
}

export default function CentralAccountPage() {
  const [accounts, setAccounts] = useState<CentralAccount[]>([]);
  const [summary, setSummary] = useState<CentralAccountSummary>(EMPTY_SUMMARY);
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
  const [selectedAccount, setSelectedAccount] = useState<CentralAccount | null>(
    null,
  );

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let keepLoading = false;

    async function loadAccounts() {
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
        const response = await api.get<CentralAccountListResponse>(
          `/admin/central-accounts?${params.toString()}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error(
            "The central account API returned an invalid response.",
          );
        }

        const nextMeta = response.data.meta;
        if (nextMeta.total > 0 && page > nextMeta.totalPages) {
          keepLoading = true;
          setPage(nextMeta.totalPages);
          return;
        }

        setAccounts(response.data.items);
        setMeta(nextMeta);
        setSummary(response.data.summary);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load central accounts.",
        );
      } finally {
        if (!controller.signal.aborted && !keepLoading) setLoading(false);
      }
    }

    void loadAccounts();
    return () => controller.abort();
  }, [page, limit, debouncedSearch, statusFilter, reloadKey]);

  const hasFilters =
    debouncedSearch.trim().length > 0 || statusFilter !== "ALL";

  return (
    <div className="mx-auto w-full max-w-9xl">
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Central accounts"
          value={summary.accounts}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Active accounts"
          value={summary.active}
          icon={<IconBuilding size={20} />}
        />
        <SummaryCard
          label="Linked organizations"
          value={summary.organizations}
          icon={<IconUsers size={20} />}
        />
        <SummaryCard
          label="Linked users"
          value={summary.users}
          icon={<IconUser size={20} />}
        />
      </div>

      {error && (
        <Alert color="red" title="Unable to load central accounts" mb="md">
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
              All central accounts
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              {loading
                ? "Loading accounts..."
                : error
                  ? "Accounts unavailable"
                  : hasFilters
                    ? `${meta.total.toLocaleString()} of ${summary.accounts.toLocaleString()} accounts`
                    : `${meta.total.toLocaleString()} accounts`}
            </Text>
          </div>
          <Group align="flex-end" wrap="wrap" className="w-full sm:w-auto">
            <TextInput
              label="Search"
              placeholder="Name, UID, or owner"
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className="w-full sm:w-auto"
            />
            <Select
              label="Status"
              className="w-full sm:w-auto"
              data={[
                { value: "ALL", label: "All statuses" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "PENDING", label: "Pending" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
              value={statusFilter}
              allowDeselect={false}
              onChange={(value) => {
                setStatusFilter(
                  value === "ACTIVE" ||
                    value === "INACTIVE" ||
                    value === "PENDING" ||
                    value === "SUSPENDED"
                    ? value
                    : "ALL",
                );
                setPage(1);
              }}
            />
          </Group>
        </Group>

        <Table.ScrollContainer minWidth={900}>
          <Table highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Account</Table.Th>
                <Table.Th>Owner</Table.Th>
                <Table.Th>Organizations</Table.Th>
                <Table.Th>Centers</Table.Th>
                <Table.Th>Users</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Created</Table.Th>
                <Table.Th>Details</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="dimmed" ta="center" py="md">
                      Loading central accounts...
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : error ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="red" ta="center" py="md">
                      Central accounts could not be loaded.
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : accounts.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={8}>
                    <Text c="dimmed" ta="center" py="md">
                      {hasFilters
                        ? "No central accounts match these filters."
                        : "No central accounts found."}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                accounts.map((account) => (
                  <Table.Tr key={account.uid}>
                    <Table.Td>
                      <Text fw={600}>{account.name}</Text>
                      {/* <Text c="dimmed" size="xs">
                        {account.uid}
                      </Text> */}
                    </Table.Td>
                    <Table.Td>
                      {account.owner_user ? (
                        <>
                          <Text>{account.owner_user.name}</Text>
                          <Text c="dimmed" size="xs">
                            {account.owner_user.email}
                          </Text>
                        </>
                      ) : (
                        <Text c="dimmed">Unassigned</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {account._count.organizations.toLocaleString()}
                    </Table.Td>
                    <Table.Td>
                      {account._count.centers.toLocaleString()}
                    </Table.Td>
                    <Table.Td>{account._count.users.toLocaleString()}</Table.Td>
                    <Table.Td>
                      <Badge
                        color={account.status === "ACTIVE" ? "green" : "gray"}
                        variant="light"
                      >
                        {account.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{formatDate(account.created_at)}</Table.Td>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        size="compact-sm"
                        leftSection={<IconEye size={15} />}
                        onClick={() => setSelectedAccount(account)}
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
        opened={selectedAccount !== null}
        onClose={() => setSelectedAccount(null)}
        title={selectedAccount?.name}
        centered
      >
        {selectedAccount && (
          <Stack gap="sm">
            <Text c="dimmed" size="sm">
              Central account details
            </Text>
            <Group justify="space-between" gap="xs">
              <Text c="dimmed">UID</Text>
              <Text size="sm">{selectedAccount.uid}</Text>
            </Group>
            <Group justify="space-between" gap="xs">
              <Text c="dimmed">Owner user UID</Text>
              <Text size="sm">
                {selectedAccount.owner_user_uid ?? "Not assigned"}
              </Text>
            </Group>
            <Group justify="space-between" gap="xs">
              <Text c="dimmed">Created by</Text>
              <Text size="sm">
                {selectedAccount.created_by_user_type ?? "Unknown"}
                {selectedAccount.created_by === null
                  ? ""
                  : ` #${selectedAccount.created_by}`}
              </Text>
            </Group>
            <Divider />
            <Group justify="space-between" gap="xs">
              <Text c="dimmed">Created</Text>
              <Text size="sm">{formatDate(selectedAccount.created_at)}</Text>
            </Group>
            <Group justify="space-between" gap="xs">
              <Text c="dimmed">Last updated</Text>
              <Text size="sm">{formatDate(selectedAccount.updated_at)}</Text>
            </Group>
          </Stack>
        )}
      </Modal>
    </div>
  );
}
