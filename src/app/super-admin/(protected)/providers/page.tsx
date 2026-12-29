"use client";

import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Card,
  Group,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  IconDownload,
  IconEye,
  IconPencil,
  IconPlus,
  IconSearch,
  IconUsersGroup,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import TablePagination from "@/components/super-admin/ui/TablePagination";
import ProviderFormModal from "../../../../components/super-admin/providers/ProviderFormModal";
import ProviderGroupsModal from "../../../../components/super-admin/providers/ProviderGroupsModal";
import ProviderViewModal from "../../../../components/super-admin/providers/ProviderViewModal";
import {
  COMPLIANCE_BADGE_COLORS,
  DEFAULT_PAGE_SIZE,
  INITIAL_PROVIDERS,
  OPEN_ADD_PROVIDER_EVENT,
  getProviderInitials,
} from "../../../../components/super-admin/providers/constants";
import type {
  ComplianceFilter,
  ProviderRecord,
} from "../../../../components/super-admin/providers/types";

const MAX_VISIBLE_STATES = 5;

export default function ProvidersPanel() {
  const [providers, setProviders] =
    useState<ProviderRecord[]>(INITIAL_PROVIDERS);
  const [filter, setFilter] = useState<ComplianceFilter>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 200);
  const [lastDebouncedSearch, setLastDebouncedSearch] =
    useState(debouncedSearch);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);

  const [formOpened, setFormOpened] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderRecord | null>(
    null,
  );
  const [viewingProvider, setViewingProvider] = useState<ProviderRecord | null>(
    null,
  );
  const [groupsOpened, setGroupsOpened] = useState(false);

  useEffect(() => {
    function openAddProviderForm() {
      setEditingProvider(null);
      setFormOpened(true);
    }

    window.addEventListener(OPEN_ADD_PROVIDER_EVENT, openAddProviderForm);
    return () =>
      window.removeEventListener(OPEN_ADD_PROVIDER_EVENT, openAddProviderForm);
  }, []);

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  const counts = useMemo(() => {
    let compliant = 0;
    let restricted = 0;
    let blocked = 0;
    let expiring = 0;
    let invitations = 0;
    for (const p of providers) {
      if (p.complianceStatus === "Compliant") compliant += 1;
      if (p.complianceStatus === "Restricted") restricted += 1;
      if (p.complianceStatus === "Blocked") blocked += 1;
      if (p.expiringWithin60Days) expiring += 1;
      if (p.isInvitation) invitations += 1;
    }
    return {
      all: providers.length,
      compliant,
      restricted,
      blocked,
      expiring,
      invitations,
      alerts: restricted + blocked,
    };
  }, [providers]);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return providers.filter((item) => {
      if (filter === "Compliant" && item.complianceStatus !== "Compliant") {
        return false;
      }
      if (filter === "Restricted" && item.complianceStatus !== "Restricted") {
        return false;
      }
      if (filter === "Blocked" && item.complianceStatus !== "Blocked") {
        return false;
      }
      if (filter === "EXPIRING_60" && !item.expiringWithin60Days) {
        return false;
      }
      if (filter === "invitation" && !item.isInvitation) {
        return false;
      }

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.credential.toLowerCase().includes(query) ||
        item.npi.includes(query) ||
        (item.group ?? "").toLowerCase().includes(query) ||
        item.clinics.toLowerCase().includes(query) ||
        item.licensedStates.some((state) => state.toLowerCase().includes(query))
      );
    });
  }, [providers, filter, debouncedSearch]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * limit;
    return filtered.slice(start, start + limit);
  }, [filtered, safePage, limit]);

  function handleSaveProvider(record: ProviderRecord, isEdit: boolean) {
    setProviders((prev) =>
      isEdit
        ? prev.map((item) => (item.uid === record.uid ? record : item))
        : [record, ...prev],
    );
  }

  const filterChips: {
    id: ComplianceFilter;
    label: string;
    count: number;
  }[] = [
    { id: "ALL", label: "All", count: counts.all },
    { id: "Compliant", label: "Compliant", count: counts.compliant },
    { id: "Restricted", label: "Restricted", count: counts.restricted },
    { id: "Blocked", label: "Blocked", count: counts.blocked },
    { id: "EXPIRING_60", label: "Expiring ≤ 60 days", count: counts.expiring },
    { id: "invitation", label: "Invitation", count: counts.invitations },
  ];

  return (
    <section className="space-y-5">
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between" align="center" gap="md" wrap="wrap">
            <Group gap="xs" wrap="wrap">
              {filterChips.map((chip) => {
                const isActive = filter === chip.id;
                return (
                  <Button
                    key={chip.id}
                    size="xs"
                    radius="xl"
                    variant={isActive ? "light" : "default"}
                    color={isActive ? "gray" : "gray"}

                    onClick={() => {
                      setFilter(chip.id);
                      setPage(1);
                    }}
                  >
                    {chip.label} {chip.count}
                  </Button>
                );
              })}
            </Group>

            <TextInput
              aria-label="Search providers"
              placeholder="Search name, NPI, state, group, or clinic..."
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              style={{ minWidth: 260, maxWidth: 340, flex: 1 }}
            />
          </Group>

          <Table.ScrollContainer minWidth={880}>
            <Table
              striped
              highlightOnHover
              verticalSpacing="sm"
              horizontalSpacing="md"
            >
              <Table.Thead>
                <Table.Tr className="text-sm!">
                  <Table.Th>Provider</Table.Th>
                  <Table.Th>NPI</Table.Th>
                  <Table.Th>Licensed states</Table.Th>
                  <Table.Th>Groups</Table.Th>
                  <Table.Th>Clinics</Table.Th>
                  <Table.Th>Compliance</Table.Th>
                  <Table.Th ta="right">Reviews 30 d</Table.Th>
                  <Table.Th ta="right">Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {paginatedItems.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={8}>
                      <Stack align="center" py="xl" gap="xs">
                        <Text size="sm" fw={500}>
                          No providers found
                        </Text>
                        <Text size="xs" c="dimmed">
                          Try adjusting your compliance filter or search query.
                        </Text>
                      </Stack>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  paginatedItems.map((item) => {
                    const visibleStates = item.licensedStates.slice(
                      0,
                      MAX_VISIBLE_STATES,
                    );
                    const extraStates =
                      item.licensedStates.length - visibleStates.length;

                    return (
                      <Table.Tr key={item.uid}>
                        <Table.Td>
                          <Group gap="sm" wrap="nowrap">
                            <Avatar
                              radius="xl"
                              size="sm"
                              color="indigo"
                              variant="light"
                            >
                              {getProviderInitials(item.name)}
                            </Avatar>
                            <div>
                              <Text size="sm" fw={600}>
                                {item.name}
                              </Text>
                              <Text size="xs" c="dimmed">
                                {item.credential} · {item.licensedStates.length}{" "}
                                states
                              </Text>
                            </div>
                          </Group>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" ff="monospace">
                            {item.npi}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Group gap={4} wrap="wrap">
                            {visibleStates.map((state) => (
                              <Badge
                                key={state}
                                variant="default"
                                size="xs"
                                radius="sm"
                              >
                                {state}
                              </Badge>
                            ))}
                            {extraStates > 0 ? (
                              <Tooltip
                                label={item.licensedStates
                                  .slice(MAX_VISIBLE_STATES)
                                  .join(", ")}
                              >
                                <Badge variant="light" color="gray" size="xs">
                                  +{extraStates}
                                </Badge>
                              </Tooltip>
                            ) : null}
                          </Group>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" c={item.group ? undefined : "dimmed"}>
                            {item.group ?? "—"}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm">{item.clinics}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Stack gap={2}>
                            <div>
                              <Badge
                                color={
                                  COMPLIANCE_BADGE_COLORS[item.complianceStatus]
                                }
                                variant="light"
                                size="sm"
                              >
                                {item.complianceStatus}
                              </Badge>
                            </div>
                            {item.complianceNote ? (
                              <Text size="xs" c="dimmed">
                                {item.complianceNote}
                              </Text>
                            ) : null}
                          </Stack>
                        </Table.Td>
                        <Table.Td ta="right">
                          <Text size="sm" fw={500}>
                            {item.reviews30d.toLocaleString()}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Group justify="flex-end" gap={4} wrap="nowrap">
                            <Tooltip label="View details">
                              <ActionIcon
                                variant="subtle"
                                color="gray"
                                aria-label={`View ${item.name}`}
                                onClick={() => setViewingProvider(item)}
                              >
                                <IconEye size={16} />
                              </ActionIcon>
                            </Tooltip>
                            <Tooltip label="Edit provider">
                              <ActionIcon
                                variant="subtle"
                                color="blue"
                                aria-label={`Edit ${item.name}`}
                                onClick={() => {
                                  setEditingProvider(item);
                                  setFormOpened(true);
                                }}
                              >
                                <IconPencil size={16} />
                              </ActionIcon>
                            </Tooltip>
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>

          <TablePagination
            page={safePage}
            limit={limit}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </Stack>
      </Card>

      <ProviderFormModal
        opened={formOpened}
        provider={editingProvider}
        providers={providers}
        onClose={() => setFormOpened(false)}
        onSave={handleSaveProvider}
      />

      <ProviderViewModal
        opened={Boolean(viewingProvider)}
        provider={viewingProvider}
        onClose={() => setViewingProvider(null)}
        onEdit={(provider) => {
          setEditingProvider(provider);
          setFormOpened(true);
        }}
      />

      <ProviderGroupsModal
        opened={groupsOpened}
        providers={providers}
        onClose={() => setGroupsOpened(false)}
      />
    </section>
  );
}
