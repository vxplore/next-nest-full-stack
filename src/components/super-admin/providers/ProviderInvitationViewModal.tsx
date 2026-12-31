"use client";

import { Badge, Card, Divider, Group, Modal, Stack, Text } from "@mantine/core";
import type {
  InvitationStatus,
  ProviderInvitation,
} from "@/lib/api/super-admin/provider";

const STATUS_COLORS: Record<InvitationStatus, string> = {
  PENDING: "yellow",
  ACCEPTED: "green",
  REVOKED: "red",
  EXPIRED: "gray",
};

type Props = {
  opened: boolean;
  invitation: ProviderInvitation | null;
  onClose: () => void;
};

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function ProviderInvitationViewModal({
  opened,
  invitation,
  onClose,
}: Props) {
  if (!invitation) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Invitation ${invitation.uid}`}
      centered
      size="lg"
    >
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <div>
            <Text fw={600} size="md">
              {invitation.data?.name || "—"}
            </Text>
            <Text size="xs" c="dimmed">
              UID: {invitation.uid} · Generation #{invitation.token_generation}
            </Text>
          </div>
          <Badge color={STATUS_COLORS[invitation.status]} variant="light">
            {invitation.status}
          </Badge>
        </Group>

        <Card withBorder radius="md" p="sm">
          <Stack gap={6}>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Email
              </Text>
              <Text size="sm">{invitation.data?.email || "—"}</Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                WhatsApp Number
              </Text>
              <Text size="sm">{invitation.data?.whatsapp_number || "—"}</Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Provider Group
              </Text>
              <Text size="sm">
                {invitation.provider_group?.name ||
                  invitation.provider_group_uid ||
                  "—"}
              </Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Intended NPI
              </Text>
              <Text size="sm" ff="monospace">
                {invitation.intended_npi || "—"}
              </Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Expires At
              </Text>
              <Text size="sm">{formatDateTime(invitation.expires_at)}</Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Consumed At
              </Text>
              <Text size="sm">{formatDateTime(invitation.consumed_at)}</Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Created By
              </Text>
              <Text size="sm">
                {invitation.created_by_user_type
                  ? ` (${invitation.created_by_user_type})`
                  : ""}
              </Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                Updated By User Type
              </Text>
              <Text size="sm">{invitation.updated_by_user_type || "—"}</Text>
            </Group>
          </Stack>
        </Card>

        <Divider label="Notifications & Delivery" labelPosition="left" />

        {invitation.notifications.length === 0 ? (
          <Text size="sm" c="dimmed">
            No notifications recorded.
          </Text>
        ) : (
          <Stack gap="xs">
            {invitation.notifications.map((notif) => (
              <Card key={notif.uid} withBorder radius="md" p="sm">
                <Stack gap={4}>
                  <Group justify="space-between">
                    <Group gap="xs">
                      <Badge size="xs" variant="outline">
                        {notif.channel}
                      </Badge>
                      <Text size="sm" fw={500}>
                        {notif.destination_snapshot}
                      </Text>
                    </Group>
                    <Badge size="xs" variant="light">
                      {notif.status}
                    </Badge>
                  </Group>
                  <Text size="xs" c="dimmed">
                    Jobs: {notif.jobs.length} (
                    {notif.jobs.map((j) => j.status).join(", ") || "none"}) ·
                    Attempts: {notif.delivery_attempts.length} (
                    {notif.delivery_attempts.map((a) => a.status).join(", ") ||
                      "none"}
                    )
                  </Text>
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}
