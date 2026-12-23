"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@tabler/icons-react";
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

  if (!open || typeof document === "undefined") return null;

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

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-3 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="magic-link-title"
    >
      <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-[560px] overflow-y-auto rounded-xl border border-border-soft bg-surface p-4 shadow-card sm:max-h-[calc(100dvh-2rem)] sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-panel pb-4">
          <div>
            <h2
              id="magic-link-title"
              className="text-lg font-semibold text-ink"
            >
              Send magic link
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              A one-time sign-in link. No password needed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid size-8 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink"
          >
            <IconX className="size-4" stroke={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="magic-patient"
              className="mb-1.5 block text-xs font-semibold text-copy"
            >
              Patient <span className="text-danger">*</span>
            </label>
            <select
              id="magic-patient"
              value={patientId}
              disabled={loadingPatients || submitting}
              onChange={(e) => setPatientId(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
            >
              {loadingPatients ? (
                <option value="">Loading patients...</option>
              ) : patients.length === 0 ? (
                <option value="">No patients available</option>
              ) : (
                patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.phone}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-copy">
              Send by
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setChannel("sms")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  channel === "sms"
                    ? "border-ink bg-portal-accent-soft/60"
                    : "border-border-soft bg-surface hover:bg-panel/50"
                }`}
              >
                <input
                  type="radio"
                  name="channel"
                  checked={channel === "sms"}
                  onChange={() => setChannel("sms")}
                  className="mt-0.5 accent-ink"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-ink">
                    SMS
                  </span>
                  <span className="block truncate text-[11px] text-muted">
                    {selectedPatient?.phone || "No phone"}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setChannel("email")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  channel === "email"
                    ? "border-ink bg-portal-accent-soft/60"
                    : "border-border-soft bg-surface hover:bg-panel/50"
                }`}
              >
                <input
                  type="radio"
                  name="channel"
                  checked={channel === "email"}
                  onChange={() => setChannel("email")}
                  className="mt-0.5 accent-ink"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-ink">
                    Email
                  </span>
                  <span className="block truncate text-[11px] text-muted">
                    {selectedPatient?.email || "No email"}
                  </span>
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <div>
              <label
                htmlFor="magic-destination"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Link opens
              </label>
              <select
                id="magic-destination"
                value={destination}
                onChange={(e) =>
                  setDestination(e.target.value as MagicLinkDestination)
                }
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              >
                <option value="refill_check_in">Refill check-in</option>
                <option value="intake_forms">Intake forms</option>
                <option value="portal_home">Patient portal home</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="magic-expiry"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Expires
              </label>
              <select
                id="magic-expiry"
                value={expiresIn}
                onChange={(e) =>
                  setExpiresIn(e.target.value as MagicLinkExpiry)
                }
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              >
                <option value="24h">After 24 hours</option>
                <option value="72h">After 72 hours</option>
                <option value="7d">After 7 days</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-panel pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-md border border-border bg-surface px-4 text-xs font-semibold text-copy hover:bg-panel"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !patientId}
              className="h-10 rounded-md bg-ink px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send link"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
