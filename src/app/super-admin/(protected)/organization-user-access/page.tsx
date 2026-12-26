"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Select,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import { useDebouncedValue } from "@mantine/hooks";
import { useEffect, useState } from "react";
import OrganizationPicker, {
  type OrganizationOption,
} from "@/components/super-admin/ui/OrganizationPicker";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";
import { ApiError } from "@/lib/api/super-admin/client";
import {
  listOrganizationUserAccessesByOrganization,
  type AccessStatus,
  type OrganizationAccessRole,
  type OrganizationUserAccessItem,
} from "@/lib/api/super-admin/organization-user-access";

const DEFAULT_PAGE_SIZE = 10;

const statusColors: Record<AccessStatus, string> = {
  ACTIVE: "green",
  INACTIVE: "gray",
  PENDING: "yellow",
  SUSPENDED: "red",
};

const roleColors: Record<OrganizationAccessRole, string> = {
  ORG_ADMIN: "blue",
  CENTER_MANAGER: "indigo",
  PATHOLOGIST: "violet",
  LAB_TECHNICIAN: "cyan",
  RECEPTIONIST: "teal",
  ACCOUNTANT: "orange",
  STAFF: "gray",
  VIEWER: "slate",
};

const roleOptions: { value: string; label: string }[] = [
  { value: "ALL", label: "All roles" },
  { value: "ORG_ADMIN", label: "Org Admin" },
  { value: "CENTER_MANAGER", label: "Center Manager" },
  { value: "PATHOLOGIST", label: "Pathologist" },
  { value: "LAB_TECHNICIAN", label: "Lab Technician" },
  { value: "RECEPTIONIST", label: "Receptionist" },
  { value: "ACCOUNTANT", label: "Accountant" },
  { value: "STAFF", label: "Staff" },
  { value: "VIEWER", label: "Viewer" },
];

const statusOptions: { value: string; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING", label: "Pending" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "SUSPENDED", label: "Suspended" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function formatValidPeriod(validFrom: string | null, validTo: string | null) {
  if (!validFrom && !validTo) return "Always";
  if (validFrom && validTo) {
    return `${formatDate(validFrom)} – ${formatDate(validTo)}`;
  }
  if (validFrom) return `From ${formatDate(validFrom)}`;
  return `Until ${formatDate(validTo!)}`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export default function OrganizationUserAccessPage() {
  const [selectedOrganization, setSelectedOrganization] =
    useState<OrganizationOption | null>(null);
  const organizationUid = selectedOrganization?.uid ?? null;

  const [accesses, setAccesses] = useState<OrganizationUserAccessItem[]>([]);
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
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    const controller = new AbortController();
    if (!organizationUid) {
      setAccesses([]);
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

    async function loadAccesses(selectedOrganizationUid: string) {
      setLoading(true);
      setError(null);

      try {
        const data = await listOrganizationUserAccessesByOrganization(
          selectedOrganizationUid,
          {
            page,
            limit,
            search: debouncedSearch,
            role:
              roleFilter !== "ALL"
                ? (roleFilter as OrganizationAccessRole)
                : undefined,
            status:
              statusFilter !== "ALL"
                ? (statusFilter as AccessStatus)
                : undefined,
          },
          controller.signal,
        );

        if (data.meta.total > 0 && page > data.meta.totalPages) {
          setPage(data.meta.totalPages);
          return;
        }

        setAccesses(data.items);
        setMeta(data.meta);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(
            requestError,
            "Unable to load organization user accesses.",
          ),
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadAccesses(organizationUid);
    return () => controller.abort();
  }, [
    organizationUid,
    page,
    limit,
    debouncedSearch,
    roleFilter,
    statusFilter,
    reloadKey,
  ]);

  const hasFilters =
    debouncedSearch.trim().length > 0 ||
    roleFilter !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div className="mx-auto w-full max-w-9xl">
      <Group align="flex-end" mb="lg" wrap="wrap">
        <div>
          <Title order={2} size="h3">
            Organization user access
          </Title>
          <Text c="dimmed" size="sm" mt={4}>
            Select an organization to view its center user accesses.
          </Text>
        </div>
        <OrganizationPicker
          className="w-full sm:w-72"
          value={selectedOrganization}
          onChange={(organization) => {
            setSelectedOrganization(organization);
            setPage(1);
            setSearch("");
            setRoleFilter("ALL");
            setStatusFilter("ALL");
            setAccesses([]);
          }}
        />
      </Group>

      {organizationUid && (
        <>
          {error && (
            <Alert
              color="red"
              title="Unable to load organization user accesses"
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
                  User accesses
                </Title>
                <Text c="dimmed" size="sm" mt={4}>
                  {loading
                    ? "Loading user accesses..."
                    : error
                      ? "User accesses unavailable"
                      : hasFilters
                        ? `${meta.total.toLocaleString()} matching accesses`
                        : `${meta.total.toLocaleString()} accesses`}
                </Text>
              </div>
              <Group align="flex-end" gap="sm" wrap="wrap">
                <Select
                  label="Role"
                  data={roleOptions}
                  value={roleFilter}
                  onChange={(value) => {
                    setRoleFilter(value ?? "ALL");
                    setPage(1);
                  }}
                  className="w-full sm:w-44"
                />
                <Select
                  label="Status"
                  data={statusOptions}
                  value={statusFilter}
                  onChange={(value) => {
                    setStatusFilter(value ?? "ALL");
                    setPage(1);
                  }}
                  className="w-full sm:w-36"
                />
                <TextInput
                  label="Search accesses"
                  placeholder="User, email, or center"
                  leftSection={<IconSearch size={16} />}
                  value={search}
                  className="w-full sm:w-auto"
                  onChange={(event) => {
                    setSearch(event.currentTarget.value);
                    setPage(1);
                  }}
                />
              </Group>
            </Group>

            <Table.ScrollContainer minWidth={900}>
              <Table highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>User</Table.Th>
                    <Table.Th>Center</Table.Th>
                    <Table.Th>Role</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Valid period</Table.Th>
                    <Table.Th>Created</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {loading ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="dimmed" ta="center" py="md">
                          Loading user accesses...
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : error ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="red" ta="center" py="md">
                          User accesses could not be loaded.
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : accesses.length === 0 ? (
                    <Table.Tr>
                      <Table.Td colSpan={6}>
                        <Text c="dimmed" ta="center" py="md">
                          {hasFilters
                            ? "No user accesses match these filters."
                            : "No user accesses found for this organization."}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ) : (
                    accesses.map((access) => (
                      <Table.Tr key={access.uid}>
                        <Table.Td>
                          <Text size="sm" fw={500}>
                            {access.user.name}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {access.user.email}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" fw={500}>
                            {access.center.name}
                          </Text>
                          {access.center.code && (
                            <Text size="xs" c="dimmed">
                              {access.center.code}
                            </Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            color={roleColors[access.role]}
                            variant="light"
                          >
                            {access.role}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            color={statusColors[access.status]}
                            variant="light"
                          >
                            {access.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Text
                            size="sm"
                            c={
                              access.valid_from || access.valid_to
                                ? undefined
                                : "dimmed"
                            }
                          >
                            {formatValidPeriod(
                              access.valid_from,
                              access.valid_to,
                            )}
                          </Text>
                        </Table.Td>
                        <Table.Td>{formatDate(access.created_at)}</Table.Td>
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
