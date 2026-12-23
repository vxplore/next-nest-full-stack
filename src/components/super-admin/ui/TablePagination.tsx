"use client";

import { Divider, Group, Pagination, Select, Text } from "@mantine/core";

const PAGE_SIZE_OPTIONS = ["10", "20", "50", "100"];

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type TablePaginationProps = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
};

export default function TablePagination({
  page,
  limit,
  total,
  totalPages,
  loading = false,
  onPageChange,
  onLimitChange,
}: TablePaginationProps) {
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <>
      <Divider mt="md" mb="md" />
      <Group justify="space-between" align="center" gap="md" wrap="wrap">
        <Group gap="md" wrap="wrap">
          <Text size="sm" c="dimmed">
            {total === 0 ? (
              "Showing 0 of 0"
            ) : (
              <>
                Showing{" "}
                <Text span fw={600} c="var(--mantine-color-text)">
                  {start.toLocaleString()}–{end.toLocaleString()}
                </Text>{" "}
                of{" "}
                <Text span fw={600} c="var(--mantine-color-text)">
                  {total.toLocaleString()}
                </Text>
              </>
            )}
          </Text>
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              Rows per page
            </Text>
            <Select
              aria-label="Rows per page"
              size="xs"
              w={72}
              data={PAGE_SIZE_OPTIONS}
              value={String(limit)}
              allowDeselect={false}
              disabled={loading}
              onChange={(value) => {
                if (!value) return;
                onLimitChange(Number(value));
              }}
            />
          </Group>
        </Group>

        <Pagination
          value={Math.min(page, Math.max(totalPages, 1))}
          total={Math.max(totalPages, 1)}
          onChange={onPageChange}
          disabled={loading}
          size="sm"
          withEdges
        />
      </Group>
    </>
  );
}
