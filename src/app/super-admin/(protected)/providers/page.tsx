"use client";

import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconBan, IconEye, IconRefresh, IconSearch } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import ProviderInvitationFormModal from "@/components/super-admin/providers/ProviderInvitationFormModal";
import ProviderInvitationViewModal from "@/components/super-admin/providers/ProviderInvitationViewModal";

import {
  DEFAULT_PAGE_SIZE,
  OPEN_ADD_PROVIDER_EVENT,
  getProviderInitials,
} from "@/components/super-admin/providers/constants";
import TablePagination from "@/components/super-admin/ui/TablePagination";
import { ApiError } from "@/lib/api/super-admin/client";
import {
  getProviderInvitations,
  resendProviderInvitation,
  revokeProviderInvitation,
  type InvitationStatus,
  type ProviderInvitation,
} from "@/lib/api/super-admin/provider";

type StatusFilter = "ALL" | InvitationStatus;

const STATUS_BADGE_COLORS: Record<InvitationStatus, string> = {
  PENDING: "yellow",
  ACCEPTED: "green",
  REVOKED: "red",
  EXPIRED: "gray",
};

const FILTER_CHIPS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "PENDING", label: "Pending" },
  { id: "ACCEPTED", label: "Accepted" },
  { id: "REVOKED", label: "Revoked" },
  { id: "EXPIRED", label: "Expired" },
];

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function ProvidersPanel() {
  const [invitations, setInvitations] = useState<ProviderInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [formOpened, setFormOpened] = useState(false);
  const [viewingInvitation, setViewingInvitation] =
    useState<ProviderInvitation | null>(null);
  const [actingUid, setActingUid] = useState<string | null>(null);

  useEffect(() => {
    function openAddProviderForm() {
      setFormOpened(true);
    }

    window.addEventListener(OPEN_ADD_PROVIDER_EVENT, openAddProviderForm);
    return () =>
      window.removeEventListener(OPEN_ADD_PROVIDER_EVENT, openAddProviderForm);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getProviderInvitations(
      {
        page,
        limit,
        search: debouncedSearch,
        ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
      },
      controller.signal,
    )
      .then((result) => {
        if (!active) return;
        setInvitations(result.items);
        setTotal(result.meta.total);
        setTotalPages(Math.max(1, result.meta.totalPages));
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        const message =
          err instanceof ApiError
            ? err.message
            : "Failed to load provider invitations";
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [page, limit, debouncedSearch, statusFilter, reloadNonce]);

  async function handleResend(item: ProviderInvitation) {
    setActingUid(item.uid);
    try {
      await resendProviderInvitation(item.uid);
      toast.success("Provider invitation resent");
      setReloadNonce((n) => n + 1);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to resend invitation";
      toast.error(message);
    } finally {
      setActingUid(null);
    }
  }

  async function handleRevoke(item: ProviderInvitation) {
    setActingUid(item.uid);
    try {
      await revokeProviderInvitation(item.uid);
      toast.success("Provider invitation revoked");
      setReloadNonce((n) => n + 1);
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : "Failed to revoke invitation";
      toast.error(message);
    } finally {
      setActingUid(null);
    }
  }

  return (
    <section className="space-y-5">
      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          <Group justify="space-between" align="center" gap="md" wrap="wrap">
            <Group gap="xs" wrap="wrap">
              {FILTER_CHIPS.map((chip) => {
                const isActive = statusFilter === chip.id;
                return (
                  <Button
                    key={chip.id}
                    size="xs"
                    radius="xl"
                    variant={isActive ? "filled" : "default"}
                    color={isActive ? "indigo" : "gray"}
                    onClick={() => {
                      setStatusFilter(chip.id);
                      setPage(1);
                    }}
                  >
                    {chip.label}
                  </Button>
                );
              })}
            </Group>

            <Group gap="sm" wrap="wrap">
              <TextInput
                aria-label="Search provider invitations"
                placeholder="Search name, email, WhatsApp, or UID..."
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setPage(1);
                }}
                style={{ minWidth: 260, maxWidth: 340 }}
              />
            </Group>
          </Group>

          <Table.ScrollContainer minWidth={900}>
            <Table
              striped
              highlightOnHover
              verticalSpacing="sm"
              horizontalSpacing="md"
            >
              <Table.Thead>
                <Table.Tr className="text-sm!">
                  <Table.Th>Name</Table.Th>
                  <Table.Th>Invitation Channel</Table.Th>
                  <Table.Th>Provider Group</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Expires At</Table.Th>
                  <Table.Th>Consumed At</Table.Th>
                  <Table.Th>Updated By User Type</Table.Th>
                  <Table.Th ta="right">Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {loading ? (
                  <Table.Tr>
                    <Table.Td colSpan={8}>
                      <Group justify="center" py="xl" gap="xs">
                        <Loader size="sm" />
                        <Text size="sm" c="dimmed">
                          Loading provider invitations...
                        </Text>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ) : invitations.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={8}>
                      <Stack align="center" py="xl" gap="xs">
                        <Text size="sm" fw={500}>
                          No provider invitations found
                        </Text>
                        <Text size="xs" c="dimmed">
                          Try adjusting your status filter or search query.
                        </Text>
                      </Stack>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  invitations.map((item) => {
                    const providerName = item.data?.name?.trim() || "—";
                    const providerEmail = item.data?.email?.trim() || "—";
                    const whatsapp = item.data?.whatsapp_number?.trim();
                    const isPending = item.status === "PENDING";
                    const isBusy = actingUid === item.uid;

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
                              {getProviderInitials(providerName)}
                            </Avatar>
                            <div>
                              <Text size="sm" fw={600}>
                                {providerName}
                              </Text>
                            </div>
                          </Group>
                        </Table.Td>
                        <Table.Td>
                          <div>
                            <Text size="sm">{providerEmail}</Text>
                            {whatsapp ? (
                              <Text size="xs" c="dimmed">
                                WhatsApp: {whatsapp}
                              </Text>
                            ) : null}
                          </div>
                        </Table.Td>
                        <Table.Td>
                          <Text
                            size="sm"
                            c={
                              item.provider_group?.name ||
                              item.provider_group_uid
                                ? undefined
                                : "dimmed"
                            }
                          >
                            {item.provider_group?.name ||
                              item.provider_group_uid ||
                              "—"}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            color={STATUS_BADGE_COLORS[item.status]}
                            variant="light"
                            size="sm"
                          >
                            {item.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm">
                            {formatDateTime(item.expires_at)}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text
                            size="sm"
                            c={item.consumed_at ? undefined : "dimmed"}
                          >
                            {formatDateTime(item.consumed_at)}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text
                            size="sm"
                            c={item.updated_by_user_type ? undefined : "dimmed"}
                          >
                            {item.updated_by_user_type ?? "—"}
                          </Text>
                        </Table.Td>

                        <Table.Td>
                          <Group justify="flex-end" gap={4} wrap="nowrap">
                            <Tooltip label="View details">
                              <ActionIcon
                                variant="subtle"
                                color="gray"
                                aria-label={`View ${providerName}`}
                                onClick={() => setViewingInvitation(item)}
                              >
                                <IconEye size={16} />
                              </ActionIcon>
                            </Tooltip>
                            {isPending ? (
                              <>
                                <Tooltip label="Resend invitation">
                                  <ActionIcon
                                    variant="subtle"
                                    color="blue"
                                    aria-label={`Resend ${providerName}`}
                                    loading={isBusy}
                                    onClick={() => void handleResend(item)}
                                  >
                                    <IconRefresh size={16} />
                                  </ActionIcon>
                                </Tooltip>
                                <Tooltip label="Revoke invitation">
                                  <ActionIcon
                                    variant="subtle"
                                    color="red"
                                    aria-label={`Revoke ${providerName}`}
                                    loading={isBusy}
                                    onClick={() => void handleRevoke(item)}
                                  >
                                    <IconBan size={16} />
                                  </ActionIcon>
                                </Tooltip>
                              </>
                            ) : null}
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
            page={page}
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

      <ProviderInvitationFormModal
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        onCreated={() => {
          setPage(1);
          setReloadNonce((n) => n + 1);
        }}
      />

      <ProviderInvitationViewModal
        opened={Boolean(viewingInvitation)}
        invitation={viewingInvitation}
        onClose={() => setViewingInvitation(null)}
      />
    </section>
  );
}
