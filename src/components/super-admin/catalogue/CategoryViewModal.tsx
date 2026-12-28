"use client";

import {
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import type { ProgramCategoryItem } from "@/lib/api/super-admin/catalogue";
import { CATEGORY_STATUS_BADGE_COLORS, formatCatalogueDate } from "./constants";

type CategoryViewModalProps = {
  opened: boolean;
  item: ProgramCategoryItem | null;
  onClose: () => void;
  onEdit: (item: ProgramCategoryItem) => void;
};

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <Group justify="space-between" align="flex-start" gap="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500} ta="right">
        {value}
      </Text>
    </Group>
  );
}

export default function CategoryViewModal({
  opened,
  item,
  onClose,
  onEdit,
}: CategoryViewModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title="Category Details" centered>
      {item ? (
        <Stack gap="sm">
          <DetailRow label="Name" value={item.name} />
          <DetailRow label="Code" value={item.code} />
          {/* <DetailRow label="UID" value={item.uid} /> */}
          <DetailRow
            label="Status"
            value={
              <Badge
                color={CATEGORY_STATUS_BADGE_COLORS[item.status]}
                variant="light"
                size="sm"
              >
                {item.status}
              </Badge>
            }
          />
          <DetailRow
            label="Linked Programs"
            value={String(item.programCount)}
          />

          <Divider my="xs" />

          <DetailRow
            label="Created At"
            value={formatCatalogueDate(item.createdAt)}
          />
          {/* <DetailRow label="Created By" value={item.createdBy ?? "—"} /> */}
          <DetailRow
            label="Updated At"
            value={formatCatalogueDate(item.updatedAt)}
          />
          <DetailRow label="Updated By" value={item.updatedBy ?? "—"} />

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            <Button
              leftSection={<IconPencil size={16} />}
              onClick={() => {
                onClose();
                onEdit(item);
              }}
            >
              Edit
            </Button>
          </Group>
        </Stack>
      ) : null}
    </Modal>
  );
}
