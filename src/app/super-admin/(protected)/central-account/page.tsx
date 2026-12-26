"use client";

import {
  ActionIcon,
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
  Tooltip,
} from "@mantine/core";
import {
  IconBuilding,
  IconEye,
  IconPencil,
  IconSearch,
  IconUser,
  IconUsers,
} from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { ApiError } from "@/lib/api/super-admin/client";
import {
  getCentralAccounts,
  updateCentralAccountStatus,
  type AccountStatus,
  type CentralAccount,
  type CentralAccountSummary,
  type UpdatableAccountStatus,
} from "@/lib/api/super-admin/central-account";
import { useEffect, useState } from "react";
import SummaryCard from "@/components/super-admin/ui/SummaryCard";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";
import { toast } from "@/components/commons/toast-message";

type StatusFilter = "ALL" | AccountStatus;

const STATUS_BADGE_COLORS: Record<AccountStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

const ALLOWED_STATUS_OPTIONS: Partial<
  Record<AccountStatus, { value: UpdatableAccountStatus; label: string }[]>
> = {
  PENDING: [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ],
  ACTIVE: [{ value: "INACTIVE", label: "Inactive" }],
  INACTIVE: [{ value: "ACTIVE", label: "Active" }],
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
  const [statusModalAccount, setStatusModalAccount] =
    useState<CentralAccount | null>(null);
  const [nextStatus, setNextStatus] = useState<UpdatableAccountStatus | null>(
    null,
  );
  const [updatingStatus, setUpdatingStatus] = useState(false);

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

      try {
        const data = await getCentralAccounts(
          {
            page,
            limit,
            search: debouncedSearch,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
          },
          controller.signal,
        );

        const nextMeta = data.meta;
        if (nextMeta.total > 0 && page > nextMeta.totalPages) {
          keepLoading = true;
          setPage(nextMeta.totalPages);
          return;
        }

        setAccounts(data.items);
        setMeta(nextMeta);
        setSummary(data.summary);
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

  function openStatusModal(account: CentralAccount) {
    const options = ALLOWED_STATUS_OPTIONS[account.status] ?? [];
    if (options.length === 0) return;
    setStatusModalAccount(account);
    setNextStatus(options[0].value);
  }

  function closeStatusModal() {
    if (updatingStatus) return;
    setStatusModalAccount(null);
    setNextStatus(null);
  }

  async function handleStatusUpdate() {
    if (!statusModalAccount || !nextStatus) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateCentralAccountStatus(
        statusModalAccount.uid,
        nextStatus,
      );
      toast.success(
        `${updated.name || "Central account"} status updated to ${updated.status}.`,
      );
      setStatusModalAccount(null);
      setNextStatus(null);
      setReloadKey((key) => key + 1);
    } catch (updateError) {
      toast.error(
        updateError instanceof ApiError || updateError instanceof Error
          ? updateError.message
          : "Unable to update central account status.",
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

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
                      <Group gap="xs" wrap="nowrap">
                        <Badge
                          color={STATUS_BADGE_COLORS[account.status]}
                          variant="light"
                        >
                          {account.status}
                        </Badge>
                        {(ALLOWED_STATUS_OPTIONS[account.status]?.length ?? 0) >
                          0 && (
                          <Tooltip label="Change status" withArrow>
                            <ActionIcon
                              variant="subtle"
                              size="sm"
                              aria-label={`Change status for ${account.name}`}
                              onClick={() => openStatusModal(account)}
                            >
                              <IconPencil size={14} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </Group>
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

      <Modal
        opened={statusModalAccount !== null}
        onClose={closeStatusModal}
        title="Change account status"
        centered
      >
        {statusModalAccount && (
          <Stack gap="md">
            <div>
              <Text size="sm" fw={600}>
                {statusModalAccount.name}
              </Text>
              <Group gap="xs" mt={4}>
                <Text size="xs" c="dimmed">
                  Current status:
                </Text>
                <Badge
                  color={STATUS_BADGE_COLORS[statusModalAccount.status]}
                  variant="light"
                  size="sm"
                >
                  {statusModalAccount.status}
                </Badge>
              </Group>
            </div>

            <Select
              label="New status"
              data={ALLOWED_STATUS_OPTIONS[statusModalAccount.status] ?? []}
              value={nextStatus}
              onChange={(value) => {
                if (value === "ACTIVE" || value === "INACTIVE") {
                  setNextStatus(value);
                }
              }}
              allowDeselect={false}
              required
            />

            <Group justify="flex-end" gap="sm">
              <Button
                variant="default"
                onClick={closeStatusModal}
                disabled={updatingStatus}
              >
                Cancel
              </Button>
              <Button
                onClick={handleStatusUpdate}
                loading={updatingStatus}
                disabled={!nextStatus}
              >
                Update status
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </div>
  );
}
