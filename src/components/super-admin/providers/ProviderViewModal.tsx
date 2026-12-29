"use client";

import {
  Avatar,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Text,
} from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { COMPLIANCE_BADGE_COLORS, getProviderInitials } from "./constants";
import type { ProviderRecord } from "./types";

type ProviderViewModalProps = {
  opened: boolean;
  provider: ProviderRecord | null;
  onClose: () => void;
  onEdit: (provider: ProviderRecord) => void;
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
      <Text component="div" size="sm" fw={500} ta="right">
        {value}
      </Text>
    </Group>
  );
}

export default function ProviderViewModal({
  opened,
  provider,
  onClose,
  onEdit,
}: ProviderViewModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Provider Details"
      centered
      size="md"
    >
      {provider ? (
        <Stack gap="md">
          <Group gap="sm">
            <Avatar radius="xl" color="indigo" variant="light" size="md">
              {getProviderInitials(provider.name)}
            </Avatar>
            <div>
              <Text fw={600} size="sm">
                {provider.name}
              </Text>
              <Text size="xs" c="dimmed">
                {provider.credential} · {provider.licensedStates.length} states
              </Text>
            </div>
          </Group>

          <Divider />

          <Stack gap="sm">
            <DetailRow label="NPI" value={provider.npi} />
            <DetailRow label="Group" value={provider.group ?? "—"} />
            <DetailRow label="Clinics" value={provider.clinics} />
            <DetailRow
              label="Reviews (30 d)"
              value={provider.reviews30d.toLocaleString()}
            />
            <DetailRow
              label="Compliance"
              value={
                <Badge
                  color={COMPLIANCE_BADGE_COLORS[provider.complianceStatus]}
                  variant="light"
                  size="sm"
                >
                  {provider.complianceStatus}
                </Badge>
              }
            />
            {provider.complianceNote ? (
              <DetailRow
                label="Compliance Note"
                value={provider.complianceNote}
              />
            ) : null}
          </Stack>

          <div>
            <Text size="sm" c="dimmed" mb={6}>
              Licensed States
            </Text>
            <Group gap={6} wrap="wrap">
              {provider.licensedStates.map((state) => (
                <Badge key={state} variant="default" size="sm" radius="sm">
                  {state}
                </Badge>
              ))}
            </Group>
          </div>

          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={onClose}>
              Close
            </Button>
            <Button
              leftSection={<IconPencil size={16} />}
              onClick={() => {
                onClose();
                onEdit(provider);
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
