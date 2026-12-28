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
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/commons/toast-message";
import TablePagination from "@/components/super-admin/ui/TablePagination";
import {
  deleteProgramCategory,
  getAllProgramCategories,
  type ProgramCategoryItem,
} from "@/lib/api/super-admin/catalogue";
import CategoryFormModal from "./CategoryFormModal";
import CategoryViewModal from "./CategoryViewModal";
import {
  CATEGORY_STATUS_BADGE_COLORS,
  CATEGORY_STATUS_FILTER_OPTIONS,
  DEFAULT_PAGE_SIZE,
  type CategoryStatusFilter,
  formatCatalogueDate,
  getErrorMessage,
} from "./constants";

export default function CategoriesPanel() {
  const [categories, setCategories] = useState<ProgramCategoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [lastDebouncedSearch, setLastDebouncedSearch] =
    useState(debouncedSearch);
  const [statusFilter, setStatusFilter] = useState<CategoryStatusFilter>("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpened, setFormOpened] = useState(false);
  const [editingItem, setEditingItem] = useState<ProgramCategoryItem | null>(
    null,
  );
  const [viewingItem, setViewingItem] = useState<ProgramCategoryItem | null>(
    null,
  );
  const [deactivatingItem, setDeactivatingItem] =
    useState<ProgramCategoryItem | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  if (lastDebouncedSearch !== debouncedSearch) {
    setLastDebouncedSearch(debouncedSearch);
    setPage(1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setLoading(true);
      setError(null);

      try {
        const data = await getAllProgramCategories(controller.signal);
        setCategories(data);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(requestError, "Unable to load program categories."),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return categories.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.uid.toLowerCase().includes(query)
      );
    });
  }, [categories, debouncedSearch, statusFilter]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * limit;
    return filtered.slice(start, start + limit);
  }, [filtered, safePage, limit]);

  function handleOpenCreate() {
    setEditingItem(null);
    setFormOpened(true);
  }

  function handleOpenEdit(item: ProgramCategoryItem) {
    setEditingItem(item);
    setFormOpened(true);
  }

  async function handleConfirmDeactivate() {
    if (!deactivatingItem || deactivating) return;
    setDeactivating(true);

    try {
      await deleteProgramCategory(deactivatingItem.uid);
      toast.success("Program category deactivated successfully.");
      setDeactivatingItem(null);
      setReloadKey((prev) => prev + 1);
    } catch (requestError) {
      toast.error(
        getErrorMessage(requestError, "Failed to deactivate program category."),
      );
    } finally {
      setDeactivating(false);
    }
  }

  return (
    <Stack gap="md" p="lg">
      <Group justify="space-between" align="center" gap="md" wrap="wrap">
        <Group gap="sm" wrap="wrap" style={{ flex: 1 }}>
          <TextInput
            aria-label="Search categories"
            placeholder="Search by name, code, or UID..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ minWidth: 260, flex: 1, maxWidth: 380 }}
          />
          <Select
            aria-label="Filter categories by status"
            data={CATEGORY_STATUS_FILTER_OPTIONS}
            value={statusFilter}
            allowDeselect={false}
            w={170}
            onChange={(value) => {
              if (!value) return;
              setStatusFilter(value as CategoryStatusFilter);
              setPage(1);
            }}
          />
        </Group>

        <Group gap="xs">
          <Tooltip label="Refresh">
            <ActionIcon
              variant="default"
              size="lg"
              aria-label="Refresh categories"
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
            Add Category
          </Button>
        </Group>
      </Group>

      {error ? (
        <Alert
          color="red"
          variant="light"
          title="Failed to load program categories"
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
                <Table.Th>Category</Table.Th>
                <Table.Th>Code</Table.Th>
                <Table.Th>Programs</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Updated</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading && categories.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Group justify="center" py="xl">
                      <Loader size="sm" />
                      <Text size="sm" c="dimmed">
                        Loading categories...
                      </Text>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ) : paginatedItems.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Stack align="center" py="xl" gap="xs">
                      <Text size="sm" fw={500}>
                        No categories found
                      </Text>
                      <Text size="xs" c="dimmed">
                        {search || statusFilter !== "ALL"
                          ? "Try adjusting your search or status filter."
                          : 'Click "Add Category" to create your first program category.'}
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
                      <Badge variant="outline" size="sm">
                        {item.code}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{item.programCount}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={CATEGORY_STATUS_BADGE_COLORS[item.status]}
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

      <CategoryFormModal
        opened={formOpened}
        item={editingItem}
        existingCodes={categories.map((category) => category.code)}
        onClose={() => setFormOpened(false)}
        onSaved={() => setReloadKey((prev) => prev + 1)}
      />

      <CategoryViewModal
        opened={Boolean(viewingItem)}
        item={viewingItem}
        onClose={() => setViewingItem(null)}
        onEdit={handleOpenEdit}
      />

      <Modal
        opened={Boolean(deactivatingItem)}
        onClose={() => {
          if (!deactivating) setDeactivatingItem(null);
        }}
        title="Deactivate Category"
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
