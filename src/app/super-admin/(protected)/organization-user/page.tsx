"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { ApiError, api } from "@/lib/api/super-admin/client";
import { useEffect, useState } from "react";
import OrganizationPicker, {
  type OrganizationOption,
} from "@/components/super-admin/ui/OrganizationPicker";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";

type UserStatus = "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
type UserType = "OWNER" | "ADMIN" | "STAFF";

type OrganizationUser = {
  uid: string;
  name: string;
  type: UserType;
  email: string;
  status: UserStatus;
  last_login_at: string | null;
  created_at: string;
};

type OrganizationUserListResponse = {
  items: OrganizationUser[];
  meta: PaginationMeta;
};

const DEFAULT_PAGE_SIZE = 10;

const statusColors: Record<UserStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

const typeColors: Record<UserType, string> = {
  OWNER: "blue",
  ADMIN: "indigo",
  STAFF: "gray",
};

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

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export default function OrganizationUserPage() {
  const [selectedOrganization, setSelectedOrganization] =
    useState<OrganizationOption | null>(null);
  const organizationUid = selectedOrganization?.uid ?? null;

  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  useEffect(() => {
    const controller = new AbortController();
    if (!organizationUid) {
      setUsers([]);
      setMeta({
        page: 1,
        limit,
        total: 0,
        totalPages: 1,
      });
      setError(null);
      setLoading(false);
      return () => controller.abort();
    }

    async function loadUsers(selectedOrganizationUid: string) {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const trimmedSearch = debouncedSearch.trim();
      if (trimmedSearch) params.set("search", trimmedSearch);

      try {
        const response = await api.get<OrganizationUserListResponse>(
          `/admin/organization-users/by-organization/${encodeURIComponent(selectedOrganizationUid)}?${params.toString()}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error(
            "The organization users API returned an invalid response.",
          );
        }

        if (
          response.data.meta.total > 0 &&
          page > response.data.meta.totalPages
        ) {
          setPage(response.data.meta.totalPages);
          return;
        }

        setUsers(response.data.items);
        setMeta(response.data.meta);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(requestError, "Unable to load organization users."),
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadUsers(organizationUid);
    return () => controller.abort();
  }, [organizationUid, page, limit, debouncedSearch, reloadKey]);

  const hasSearch = debouncedSearch.trim().length > 0;

  return (
    <div className="mx-auto w-full max-w-9xl">
      <Group align="flex-end" mb="lg" wrap="wrap">
        <div>
          <Title order={2} size="h3">
            Organization users
          </Title>
          <Text c="dimmed" size="sm" mt={4}>
            Select an organization to view its users.
          </Text>
        </div>
        <OrganizationPicker
          className="w-full sm:w-72"
          value={selectedOrganization}
          onChange={(organization) => {
            setSelectedOrganization(organization);
            setPage(1);
            setSearch("");
            setUsers([]);
          }}
        />
      </Group>

      {organizationUid && (
        <>
          {error && (
            <Alert
              color="red"
              title="Unable to load organization users"
              mb="md"
            >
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
                <Title order={3} size="h4">
                  Users
                </Title>
                <Text c="dimmed" size="sm" mt={4}>
                  {loading
                    ? "Loading users..."
                    : error
                      ? "Users unavailable"
                      : hasSearch
                        ? `${meta.total.toLocaleString()} matching users`
                        : `${meta.total.toLocaleString()} users`}
                </Text>
              </div>
              <TextInput
                label="Search users"
                placeholder="Name or email"
                leftSection={<IconSearch size={16} />}
                value={search}
                className="w-full sm:w-auto"
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setPage(1);
                }}
              />
            </Group>

            <Table.ScrollContainer minWidth={900}>
              <Table highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Name</Table.Th>
                    <Table.Th>Email</Table.Th>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Last login</Table.Th>
                    <Table.Th>Created</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {loading ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="dimmed" ta="center" py="md">
                          Loading users...
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : error ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="red" ta="center" py="md">
                          Users could not be loaded.
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : users.length === 0 ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="dimmed" ta="center" py="md">
                          {hasSearch
                            ? "No users match this search."
                            : "No users found for this organization."}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    users.map((user) => (
                      <Table.Tr key={user.uid}>
                        <Table.Td>{user.name}</Table.Td>
                        <Table.Td>{user.email}</Table.Td>
                        <Table.Td>
                          <Badge color={typeColors[user.type]} variant="light">
                            {user.type}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            color={statusColors[user.status]}
                            variant="light"
                          >
                            {user.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Text
                            size="sm"
                            c={user.last_login_at ? undefined : "dimmed"}
                          >
                            {user.last_login_at
                              ? formatDateTime(user.last_login_at)
                              : "Never"}
                          </Text>
                        </Table.Td>
                        <Table.Td>{formatDate(user.created_at)}</Table.Td>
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
        </>
      )}
    </div>
  );
}
