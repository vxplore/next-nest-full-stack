"use client";

import {
  Button,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useState } from "react";
import { toast } from "@/components/commons/toast-message";
import { ApiError } from "@/lib/api/super-admin/client";
import {
  createProviderInvitation,
  type ProviderInvitation,
} from "@/lib/api/super-admin/provider";

type ContactChannel = "EMAIL" | "WHATSAPP";

type Props = {
  opened: boolean;
  onClose: () => void;
  onCreated: (invitation: ProviderInvitation) => void;
};

export default function ProviderInvitationFormModal({
  opened,
  onClose,
  onCreated,
}: Props) {
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<ContactChannel>("EMAIL");
  const [email, setEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [expiresInDays, setExpiresInDays] = useState<number>(7);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setName("");
    setChannel("EMAIL");
    setEmail("");
    setWhatsappNumber("");
    setExpiresInDays(7);
    setError(null);
  }

  function handleClose() {
    if (submitting) return;
    resetForm();
    onClose();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedWhatsapp = whatsappNumber.replace(/[\s()-]/g, "").trim();

    if (!trimmedName) {
      setError("Provider name is required.");
      return;
    }

    if (channel === "EMAIL") {
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError("Please enter a valid email address.");
        return;
      }
    } else if (
      !trimmedWhatsapp ||
      !/^\+?[1-9]\d{6,14}$/.test(trimmedWhatsapp)
    ) {
      setError("WhatsApp number must be a valid international phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createProviderInvitation({
        name: trimmedName,
        ...(channel === "EMAIL"
          ? { email: trimmedEmail }
          : { whatsapp_number: trimmedWhatsapp }),
        expires_in_days: expiresInDays,
      });
      toast.success("Provider invitation created successfully");
      onCreated(created);
      resetForm();
      onClose();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to create provider invitation";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Invite Provider"
      centered
      size="md"
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          <TextInput
            label="Name"
            placeholder="Dr. Alicia Moreno"
            required
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />

          <div>
            <Text size="sm" fw={500} mb={4}>
              Invitation Channel
            </Text>
            <SegmentedControl
              fullWidth
              value={channel}
              onChange={(value) => {
                setChannel(value as ContactChannel);
                setError(null);
              }}
              data={[
                { label: "Email", value: "EMAIL" },
                { label: "WhatsApp", value: "WHATSAPP" },
              ]}
            />
          </div>

          {channel === "EMAIL" ? (
            <TextInput
              label="Email"
              type="email"
              required
              placeholder="alicia.moreno@example.com"
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
            />
          ) : (
            <TextInput
              label="WhatsApp Number"
              required
              placeholder="+15551234567"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.currentTarget.value)}
            />
          )}

          <NumberInput
            label="Expires In (Days)"
            min={1}
            max={90}
            value={expiresInDays}
            onChange={(val) =>
              setExpiresInDays(typeof val === "number" ? val : 7)
            }
          />
          {error ? (
            <div className="text-sm text-red-600" role="alert">
              {error}
            </div>
          ) : null}
          <Group justify="flex-end" mt="sm">
            <Button
              variant="default"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting} className="btn-primary">
              Send Invitation
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
