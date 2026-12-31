"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  Radio,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  fetchPatientOptions,
  sendPatientMagicLink,
} from "../../../lib/api/clinic/patients";
import type {
  MagicLinkChannel,
  MagicLinkDestination,
  MagicLinkExpiry,
  PatientOption,
} from "./types";

type SendMagicLinkModalProps = {
  open: boolean;
  initialPatientId?: string;
  onClose: () => void;
  onSent?: (message: string) => void;
};

const DESTINATION_OPTIONS: { value: MagicLinkDestination; label: string }[] = [
  { value: "refill_check_in", label: "Refill check-in" },
  { value: "intake_form", label: "Intake form" },
  { value: "patient_portal", label: "Patient portal" },
];

const EXPIRY_OPTIONS: { value: MagicLinkExpiry; label: string }[] = [
  { value: "24h", label: "After 24 hours" },
  { value: "48h", label: "After 48 hours" },
  { value: "7d", label: "After 7 days" },
];

export default function SendMagicLinkModal({
  open,
  initialPatientId,
  onClose,
  onSent,
}: SendMagicLinkModalProps) {
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [patientId, setPatientId] = useState(initialPatientId ?? "");
  const [channel, setChannel] = useState<MagicLinkChannel>("sms");
  const [destination, setDestination] =
    useState<MagicLinkDestination>("refill_check_in");
  const [expiresIn, setExpiresIn] = useState<MagicLinkExpiry>("24h");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();

    void Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return;
        setLoadingPatients(true);
        setError("");
        return fetchPatientOptions("", controller.signal);
      })
      .then((list) => {
        if (!list || controller.signal.aborted) return;
        setPatients(list);
        const fallback =
          initialPatientId && list.some((p) => p.id === initialPatientId)
            ? initialPatientId
            : (list[0]?.id ?? "");
        setPatientId(fallback);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Could not load patients.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPatients(false);
      });

    return () => controller.abort();
  }, [open, initialPatientId]);

  const selectedPatient = patients.find((p) => p.id === patientId);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!patientId) {
      setError("Select a patient first.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const result = await sendPatientMagicLink({
        patientId,
        channel,
        destination,
        expiresIn,
      });
      notifications.show({
        title: "Magic link sent",
        message: `Magic link sent to ${result.sentTo}.`,
        color: "teal",
      });
      onSent?.(`Magic link sent to ${result.sentTo}.`);
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to send magic link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title={
        <Stack gap={2}>
          <Text fw={600} size="md">
            Send magic link
          </Text>
          <Text size="xs" c="dimmed">
            A one-time sign-in link. No password needed.
          </Text>
        </Stack>
      }
      size="md"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="sm">
          {error && (
            <Alert color="red" variant="light">
              {error}
            </Alert>
          )}

          <Select
            label="Patient"
            required
            placeholder={
              loadingPatients ? "Loading patients..." : "Select a patient"
            }
            data={patients.map((p) => ({
              value: p.id,
              label: [p.name, p.phone || p.email].filter(Boolean).join(" · "),
            }))}
            value={patientId || null}
            onChange={(val) => setPatientId(val || "")}
            searchable
          />

          <Radio.Group
            label="Send by"
            value={channel}
            onChange={(val) => setChannel(val as MagicLinkChannel)}
          >
            <Group mt="xs" grow>
              <Radio
                value="sms"
                label={
                  <Stack gap={0}>
                    <Text size="sm" fw={500}>
                      SMS
                    </Text>
                    <Text size="xs" c="dimmed">
                      {selectedPatient?.phone || "No phone on file"}
                    </Text>
                  </Stack>
                }
              />
              <Radio
                value="email"
                label={
                  <Stack gap={0}>
                    <Text size="sm" fw={500}>
                      Email
                    </Text>
                    <Text size="xs" c="dimmed">
                      {selectedPatient?.email || "No email on file"}
                    </Text>
                  </Stack>
                }
              />
            </Group>
          </Radio.Group>

          <Group grow>
            <Select
              label="Link opens"
              data={DESTINATION_OPTIONS}
              value={destination}
              onChange={(val) =>
                setDestination((val || "refill_check_in") as MagicLinkDestination)
              }
            />
            <Select
              label="Expires"
              data={EXPIRY_OPTIONS}
              value={expiresIn}
              onChange={(val) =>
                setExpiresIn((val || "24h") as MagicLinkExpiry)
              }
            />
          </Group>

          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" color="dark" loading={submitting}>
              Send link
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
