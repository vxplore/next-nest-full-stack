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
import type { ProgramListItem } from "@/lib/api/super-admin/catalogue";
import {
  PROGRAM_STATUS_BADGE_COLORS,
  PROGRAM_VERSION_STATUS_COLORS,
  formatCatalogueDate,
} from "./constants";

type ProgramViewModalProps = {
  opened: boolean;
  item: ProgramListItem | null;
  onClose: () => void;
  onEdit: (item: ProgramListItem) => void;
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

export default function ProgramViewModal({
  opened,
  item,
  onClose,
  onEdit,
}: ProgramViewModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title="Program Details" centered>
      {item ? (
        <Stack gap="sm">
          <DetailRow label="Name" value={item.name} />
          {/* <DetailRow label="UID" value={item.uid} /> */}
          <DetailRow
            label="Category"
            value={`${item.category} (${item.categoryCode})`}
          />
          <DetailRow label="Owner Type" value={item.ownerType} />
          <DetailRow
            label="Status"
            value={
              <Badge
                color={PROGRAM_STATUS_BADGE_COLORS[item.status]}
                variant="light"
                size="sm"
              >
                {item.status}
              </Badge>
            }
          />
          <DetailRow
            label="Latest Version"
            value={
              item.latestVersion !== null ? (
                <Group gap="xs" justify="flex-end">
                  <Text size="sm" fw={500}>
                    v{item.latestVersion}
                  </Text>
                  {item.latestVersionStatus ? (
                    <Badge
                      color={
                        PROGRAM_VERSION_STATUS_COLORS[item.latestVersionStatus]
                      }
                      variant="light"
                      size="sm"
                    >
                      {item.latestVersionStatus}
                    </Badge>
                  ) : null}
                </Group>
              ) : (
                "—"
              )
            }
          />
          <DetailRow
            label="Active Centers"
            value={String(item.activeCenters)}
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
          {/* <DetailRow label="Updated By" value={item.updatedBy ?? "—"} /> */}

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
