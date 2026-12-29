"use client";

import { Badge, Button, Group, Modal, Stack, Table, Text } from "@mantine/core";
import { useMemo } from "react";
import type { ProviderGroupSummary, ProviderRecord } from "./types";

type ProviderGroupsModalProps = {
  opened: boolean;
  providers: ProviderRecord[];
  onClose: () => void;
};

export default function ProviderGroupsModal({
  opened,
  providers,
  onClose,
}: ProviderGroupsModalProps) {
  const groups = useMemo<ProviderGroupSummary[]>(() => {
    const map = new Map<string, ProviderGroupSummary>();
    for (const provider of providers) {
      const groupName = provider.group ?? "Independent (No group)";
      const existing = map.get(groupName) ?? {
        name: groupName,
        providerCount: 0,
        compliantCount: 0,
        alertCount: 0,
      };
      existing.providerCount += 1;
      if (provider.complianceStatus === "Compliant") {
        existing.compliantCount += 1;
      } else {
        existing.alertCount += 1;
      }
      map.set(groupName, existing);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [providers]);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Provider Groups"
      centered
      size="lg"
    >
      <Stack gap="md">
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Group</Table.Th>
              <Table.Th>Providers</Table.Th>
              <Table.Th>Compliant</Table.Th>
              <Table.Th>Alerts</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {groups.map((group) => (
              <Table.Tr key={group.name}>
                <Table.Td>
                  <Text size="sm" fw={600}>
                    {group.name}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="sm">{group.providerCount}</Text>
                </Table.Td>
                <Table.Td>
                  <Badge color="green" variant="light" size="sm">
                    {group.compliantCount}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Badge
                    color={group.alertCount > 0 ? "yellow" : "gray"}
                    variant="light"
                    size="sm"
                  >
                    {group.alertCount}
                  </Badge>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>

        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Close
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
