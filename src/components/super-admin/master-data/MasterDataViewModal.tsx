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
import type {
  MasterDataKind,
  MasterQualificationRecord,
  MasterSpecialtyRecord,
} from "@/lib/api/super-admin/master-data";
import {
  KIND_LABELS,
  STATUS_BADGE_COLORS,
  formatMasterDate,
  getScopeLabel,
} from "./constants";

type MasterDataItem = MasterQualificationRecord | MasterSpecialtyRecord;

type MasterDataViewModalProps = {
  opened: boolean;
  kind: MasterDataKind;
  item: MasterDataItem | null;
  onClose: () => void;
  onEdit: (item: MasterDataItem) => void;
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

export default function MasterDataViewModal({
  opened,
  kind,
  item,
  onClose,
  onEdit,
}: MasterDataViewModalProps) {
  const label = KIND_LABELS[kind].singular;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`${label} Details`}
      centered
    >
      {item ? (
        <Stack gap="sm">
          <DetailRow label="Name" value={item.name} />
          {kind === "qualification" && "abbreviation" in item ? (
            <DetailRow label="Abbreviation" value={item.abbreviation} />
          ) : null}
          {/* <DetailRow label="UID" value={item.uid} /> */}
          <DetailRow
            label="Status"
            value={
              <Badge
                color={STATUS_BADGE_COLORS[item.status]}
                variant="light"
                size="sm"
              >
                {item.status}
              </Badge>
            }
          />
          <DetailRow label="Scope" value={getScopeLabel(item)} />
          {item.centralAccountUid ? (
            <DetailRow
              label="Central Account UID"
              value={item.centralAccountUid}
            />
          ) : null}
          {item.organizationUid ? (
            <DetailRow label="Organization UID" value={item.organizationUid} />
          ) : null}
          {item.centerUid ? (
            <DetailRow label="Center UID" value={item.centerUid} />
          ) : null}

          <Divider my="xs" />

          <DetailRow
            label="Created At"
            value={formatMasterDate(item.createdAt)}
          />
          {/* <DetailRow label="Created By" value={item.createdBy ?? "—"} /> */}
          <DetailRow
            label="Updated At"
            value={formatMasterDate(item.updatedAt)}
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
