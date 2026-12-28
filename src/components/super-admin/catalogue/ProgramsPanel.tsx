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
  IconEye,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSwitchHorizontal,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import TablePagination from "@/components/super-admin/ui/TablePagination";
import {
  getPrograms,
  updateProgramStatus,
  type ProgramListItem,
  type ProgramStatus,
} from "@/lib/api/super-admin/catalogue";
import ProgramFormModal from "./ProgramFormModal";
import ProgramViewModal from "./ProgramViewModal";
import {
  DEFAULT_PAGE_SIZE,
  PROGRAM_ALL_STATUS_OPTIONS,
  PROGRAM_STATUS_BADGE_COLORS,
  PROGRAM_STATUS_FILTER_OPTIONS,
  PROGRAM_VERSION_STATUS_COLORS,
  type ProgramStatusFilter,
  formatCatalogueDate,
  getErrorMessage,
} from "./constants";

export default function ProgramsPanel() {
  const [items, setItems] = useState<ProgramListItem[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [lastDebouncedSearch, setLastDebouncedSearch] =
    useState(debouncedSearch);
  const [statusFilter, setStatusFilter] = useState<ProgramStatusFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpened, setFormOpened] = useState(false);
  const [editingItem, setEditingItem] = useState<ProgramListItem | null>(null);
  const [viewingItem, setViewingItem] = useState<ProgramListItem | null>(null);
  const [statusModalItem, setStatusModalItem] =
    useState<ProgramListItem | null>(null);
  const [nextStatus, setNextStatus] = useState<ProgramStatus>("ACTIVE");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadPrograms() {
      setLoading(true);
      setError(null);

      try {
        const data = await getPrograms(
          {
            search: debouncedSearch,
            status: statusFilter !== "ALL" ? statusFilter : undefined,
          },
          controller.signal,
        );
        setItems(data.items);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(requestError, "Unable to load programs."));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPrograms();
    return () => controller.abort();
  }, [debouncedSearch, statusFilter, reloadKey]);

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * limit;
    return items.slice(start, start + limit);
  }, [items, safePage, limit]);

  function handleOpenCreate() {
    setEditingItem(null);
    setFormOpened(true);
  }

  function handleOpenEdit(item: ProgramListItem) {
    setEditingItem(item);
    setFormOpened(true);
  }

  function handleOpenStatusModal(item: ProgramListItem) {
    setStatusModalItem(item);
    setNextStatus(item.status);
  }

  async function handleConfirmStatusUpdate() {
    if (!statusModalItem || updatingStatus) return;
    setUpdatingStatus(true);

    try {
      await updateProgramStatus(statusModalItem.uid, nextStatus);
      toast.success("Program status updated successfully.");
      setStatusModalItem(null);
      setReloadKey((prev) => prev + 1);
    } catch (requestError) {
      toast.error(
        getErrorMessage(requestError, "Failed to update program status."),
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <Stack gap="md" p="lg">
      <Group justify="space-between" align="center" gap="md" wrap="wrap">
        <Group gap="sm" wrap="wrap" style={{ flex: 1 }}>
          <TextInput
            aria-label="Search programs"
            placeholder="Search by program name or category..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ minWidth: 260, flex: 1, maxWidth: 380 }}
          />
          <Select
            aria-label="Filter programs by status"
            data={PROGRAM_STATUS_FILTER_OPTIONS}
            value={statusFilter}
            allowDeselect={false}
            w={170}
            onChange={(value) => {
              if (!value) return;
              setStatusFilter(value as ProgramStatusFilter);
              setPage(1);
            }}
          />
        </Group>

        <Group gap="xs">
          <Tooltip label="Refresh">
            <ActionIcon
              variant="default"
              size="lg"
              aria-label="Refresh programs"
              onClick={() => setReloadKey((prev) => prev + 1)}
              disabled={loading}
            >
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={handleOpenCreate}
            className="btn-primary"
          >
            Add Program
          </Button>
        </Group>
      </Group>

      {error ? (
        <Alert color="red" variant="light" title="Failed to load programs">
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
        <Table.ScrollContainer minWidth={720}>
          <Table
            striped
            highlightOnHover
            verticalSpacing="sm"
            horizontalSpacing="md"
          >
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Program</Table.Th>
                <Table.Th>Category</Table.Th>
                <Table.Th>Version</Table.Th>
                <Table.Th>Active Centers</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Updated</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading && items.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Group justify="center" py="xl">
                      <Loader size="sm" />
                      <Text size="sm" c="dimmed">
                        Loading programs...
                      </Text>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ) : paginatedItems.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Stack align="center" py="xl" gap="xs">
                      <Text size="sm" fw={500}>
                        No programs found
                      </Text>
                      <Text size="xs" c="dimmed">
                        {search || statusFilter !== "ALL"
                          ? "Try adjusting your search or status filter."
                          : 'Click "Add Program" to create your first platform program.'}
                      </Text>
                    </Stack>
                  </Table.Td>
                </Table.Tr>
              ) : (
                paginatedItems.map((item) => (
                  <Table.Tr key={item.uid}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {item.name}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" color="teal" size="sm">
                        {item.category}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {item.latestVersion !== null ? (
                        <Group gap={6} wrap="nowrap">
                          <Text size="sm">v{item.latestVersion}</Text>
                          {item.latestVersionStatus ? (
                            <Badge
                              color={
                                PROGRAM_VERSION_STATUS_COLORS[
                                  item.latestVersionStatus
                                ]
                              }
                              variant="light"
                              size="xs"
                            >
                              {item.latestVersionStatus}
                            </Badge>
                          ) : null}
                        </Group>
                      ) : (
                        <Text size="sm" c="dimmed">
                          —
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{item.activeCenters}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={PROGRAM_STATUS_BADGE_COLORS[item.status]}
                        variant="light"
                        size="sm"
                      >
                        {item.status}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {formatCatalogueDate(item.updatedAt)}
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
                        <Tooltip label="Change status">
                          <ActionIcon
                            variant="subtle"
                            color="teal"
                            aria-label={`Change status for ${item.name}`}
                            onClick={() => handleOpenStatusModal(item)}
                          >
                            <IconSwitchHorizontal size={16} />
                          </ActionIcon>
                        </Tooltip>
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
        page={safePage}
        limit={limit}
        total={total}
        totalPages={totalPages}
        loading={loading}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      <ProgramFormModal
        opened={formOpened}
        item={editingItem}
        onClose={() => setFormOpened(false)}
        onSaved={() => setReloadKey((prev) => prev + 1)}
      />

      <ProgramViewModal
        opened={Boolean(viewingItem)}
        item={viewingItem}
        onClose={() => setViewingItem(null)}
        onEdit={handleOpenEdit}
      />

      <Modal
        opened={Boolean(statusModalItem)}
        onClose={() => {
          if (!updatingStatus) setStatusModalItem(null);
        }}
        title="Update Program Status"
        centered
      >
        <Stack gap="md">
          <Text size="sm">
            Select a new status for{" "}
            <Text span fw={600}>
              {statusModalItem?.name}
            </Text>
            .
          </Text>
          <Select
            label="Status"
            data={PROGRAM_ALL_STATUS_OPTIONS}
            value={nextStatus}
            allowDeselect={false}
            disabled={updatingStatus}
            onChange={(value) => {
              if (value) setNextStatus(value as ProgramStatus);
            }}
          />
          <Group justify="flex-end">
            <Button
              variant="default"
              onClick={() => setStatusModalItem(null)}
              disabled={updatingStatus}
            >
              Cancel
            </Button>
            <Button
              loading={updatingStatus}
              disabled={nextStatus === statusModalItem?.status}
              onClick={handleConfirmStatusUpdate}
              className="btn-primary"
            >
              Update Status
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
