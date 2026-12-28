"use client";

import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import {
  IconBan,
  IconEye,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import TablePagination, {
  type PaginationMeta,
} from "@/components/super-admin/ui/TablePagination";
import {
  deleteMasterQualification,
  deleteMasterSpecialty,
  getMasterQualifications,
  getMasterSpecialties,
  type MasterDataKind,
  type MasterQualificationRecord,
  type MasterSpecialtyRecord,
} from "@/lib/api/super-admin/master-data";
import MasterDataFormModal from "./MasterDataFormModal";
import MasterDataViewModal from "./MasterDataViewModal";
import {
  DEFAULT_PAGE_SIZE,
  KIND_LABELS,
  STATUS_BADGE_COLORS,
  STATUS_FILTER_OPTIONS,
  type StatusFilter,
  formatMasterDate,
  getErrorMessage,
  getScopeLabel,
} from "./constants";

type MasterDataItem = MasterQualificationRecord | MasterSpecialtyRecord;

type MasterDataPanelProps = {
  kind: MasterDataKind;
};

export default function MasterDataPanel({ kind }: MasterDataPanelProps) {
  const labels = KIND_LABELS[kind];

  const [items, setItems] = useState<MasterDataItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [lastDebouncedSearch, setLastDebouncedSearch] =
    useState(debouncedSearch);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpened, setFormOpened] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterDataItem | null>(null);
  const [viewingItem, setViewingItem] = useState<MasterDataItem | null>(null);
  const [deactivatingItem, setDeactivatingItem] =
    useState<MasterDataItem | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let keepLoading = false;

    async function loadItems() {
      setLoading(true);
      setError(null);

      try {
        const params = {
          page,
          limit,
          search: debouncedSearch,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
        };
        const data =
          kind === "qualification"
            ? await getMasterQualifications(params, controller.signal)
            : await getMasterSpecialties(params, controller.signal);

        if (data.meta.total > 0 && page > data.meta.totalPages) {
          keepLoading = true;
          setPage(data.meta.totalPages);
          return;
        }

        setItems(data.items);
        setMeta(data.meta);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(
            requestError,
            `Unable to load ${labels.plural.toLowerCase()}.`,
          ),
        );
      } finally {
        if (!controller.signal.aborted && !keepLoading) {
          setLoading(false);
        }
      }
    }

    loadItems();
    return () => controller.abort();
  }, [
    kind,
    page,
    limit,
    debouncedSearch,
    statusFilter,
    reloadKey,
    labels.plural,
  ]);

  function handleOpenCreate() {
    setEditingItem(null);
    setFormOpened(true);
  }

  function handleOpenEdit(item: MasterDataItem) {
    setEditingItem(item);
    setFormOpened(true);
  }

  async function handleConfirmDeactivate() {
    if (!deactivatingItem || deactivating) return;
    setDeactivating(true);

    try {
      if (kind === "qualification") {
        await deleteMasterQualification(deactivatingItem.uid);
      } else {
        await deleteMasterSpecialty(deactivatingItem.uid);
      }
      toast.success(`${labels.singular} deactivated successfully.`);
      setDeactivatingItem(null);
      setReloadKey((prev) => prev + 1);
    } catch (requestError) {
      toast.error(
        getErrorMessage(
          requestError,
          `Failed to deactivate ${labels.singular.toLowerCase()}.`,
        ),
      );
    } finally {
      setDeactivating(false);
    }
  }

  const colSpan = kind === "qualification" ? 6 : 5;

  return (
    <Stack gap="md" p="lg">
      <Group justify="space-between" align="center" gap="md" wrap="wrap">
        <Group gap="sm" wrap="wrap" style={{ flex: 1 }}>
          <TextInput
            aria-label={`Search ${labels.plural.toLowerCase()}`}
            placeholder={
              kind === "qualification"
                ? "Search by name, abbreviation, or UID..."
                : "Search by name or UID..."
            }
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ minWidth: 260, flex: 1, maxWidth: 380 }}
          />
          <Select
            aria-label="Filter by status"
            data={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            allowDeselect={false}
            w={170}
            onChange={(value) => {
              if (!value) return;
              setStatusFilter(value as StatusFilter);
              setPage(1);
            }}
          />
        </Group>

        <Group gap="xs">
          <Tooltip label="Refresh">
            <ActionIcon
              variant="default"
              size="lg"
              aria-label={`Refresh ${labels.plural.toLowerCase()}`}
              onClick={() => setReloadKey((prev) => prev + 1)}
              disabled={loading}
            >
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={handleOpenCreate}
          >
            Add {labels.singular}
          </Button>
        </Group>
      </Group>

      {error ? (
        <Alert
          color="red"
          variant="light"
          title={`Failed to load ${labels.plural.toLowerCase()}`}
        >
          <Group justify="space-between" align="center">
            <Text size="sm">{error}</Text>
            <Button
              size="xs"
              variant="light"
              color="red"
              onClick={() => setReloadKey((prev) => prev + 1)}
            >
              Retry
            </Button>
          </Group>
        </Alert>
      ) : null}

      <Card withBorder radius="md" p={0}>
        <Table.ScrollContainer minWidth={680}>
          <Table
            striped
            highlightOnHover
            verticalSpacing="sm"
            horizontalSpacing="md"
          >
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{labels.singular}</Table.Th>
                {kind === "qualification" ? (
                  <Table.Th>Abbreviation</Table.Th>
                ) : null}
                <Table.Th>Scope</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Updated</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading && items.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={colSpan}>
                    <Group justify="center" py="xl">
                      <Loader size="sm" />
                      <Text size="sm" c="dimmed">
                        Loading {labels.plural.toLowerCase()}...
                      </Text>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ) : items.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={colSpan}>
                    <Stack align="center" py="xl" gap="xs">
                      <Text size="sm" fw={500}>
                        No {labels.plural.toLowerCase()} found
                      </Text>
                      <Text size="xs" c="dimmed">
                        {search || statusFilter !== "ALL"
                          ? "Try adjusting your search or status filter."
                          : `Click "Add ${labels.singular}" to create your first entry.`}
                      </Text>
                    </Stack>
                  </Table.Td>
                </Table.Tr>
              ) : (
                items.map((item) => (
                  <Table.Tr key={item.uid}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {item.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {item.uid}
                      </Text>
                    </Table.Td>
                    {kind === "qualification" ? (
                      <Table.Td>
                        <Badge variant="outline" size="sm">
                          {"abbreviation" in item ? item.abbreviation : "—"}
                        </Badge>
                      </Table.Td>
                    ) : null}
                    <Table.Td>
                      <Badge variant="light" color="blue" size="sm">
                        {getScopeLabel(item)}
                      </Badge>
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
                      <Text size="sm" c="dimmed">
                        {formatMasterDate(item.updatedAt)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group justify="flex-end" gap={4} wrap="nowrap">
                        <Tooltip label="View details">
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            aria-label={`View ${item.name}`}
                            onClick={() => setViewingItem(item)}
                          >
                            <IconEye size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Edit">
                          <ActionIcon
                            variant="subtle"
                            color="blue"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => handleOpenEdit(item)}
                          >
                            <IconPencil size={16} />
                          </ActionIcon>
                        </Tooltip>
                        {item.status !== "INACTIVE" ? (
                          <Tooltip label="Deactivate">
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              aria-label={`Deactivate ${item.name}`}
                              onClick={() => setDeactivatingItem(item)}
                            >
                              <IconBan size={16} />
                            </ActionIcon>
                          </Tooltip>
                        ) : null}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Card>

      <TablePagination
        page={meta.page}
        limit={meta.limit}
        total={meta.total}
        totalPages={meta.totalPages}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      <MasterDataFormModal
        opened={formOpened}
        kind={kind}
        item={editingItem}
        onClose={() => setFormOpened(false)}
        onSaved={() => setReloadKey((prev) => prev + 1)}
      />

      <MasterDataViewModal
        opened={Boolean(viewingItem)}
        kind={kind}
        item={viewingItem}
        onClose={() => setViewingItem(null)}
        onEdit={handleOpenEdit}
      />

      <Modal
        opened={Boolean(deactivatingItem)}
        onClose={() => {
          if (!deactivating) setDeactivatingItem(null);
        }}
        title={`Deactivate ${labels.singular}`}
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            Are you sure you want to deactivate{" "}
            <Text span fw={600}>
              {deactivatingItem?.name}
            </Text>
            ? It will be marked as inactive.
          </Text>
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() => setDeactivatingItem(null)}
              disabled={deactivating}
            >
              Cancel
            </Button>
            <Button
              color="red"
              loading={deactivating}
              onClick={handleConfirmDeactivate}
            >
              Deactivate
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
