import { Card, Group, Text } from "@mantine/core";
import React from "react";

const SummaryCard = ({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) => {
  return (
    <Card withBorder radius="md" p="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Text c="dimmed" size="sm">
            {label}
          </Text>
          <Text fw={700} size="xl" mt={4}>
            {value.toLocaleString()}
          </Text>
        </div>
        <div className="rounded-md bg-surface-muted p-2 text-primary">
          {icon}
        </div>
      </Group>
    </Card>
  );
};

export default SummaryCard;
