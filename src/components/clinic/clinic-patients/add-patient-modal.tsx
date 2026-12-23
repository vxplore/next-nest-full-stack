"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@tabler/icons-react";
import { createPatient } from "../../../lib/api/clinic/patients";
import type { PatientLanguage } from "./types";

type AddPatientModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
};

const US_STATES = [
  "AL",
  "AK",
  "AZ",
  "AR",
  "CA",
  "CO",
  "CT",
  "DE",
  "FL",
  "GA",
  "HI",
  "ID",
  "IL",
  "IN",
  "IA",
  "KS",
  "KY",
  "LA",
  "ME",
  "MD",
  "MA",
  "MI",
  "MN",
  "MS",
  "MO",
  "MT",
  "NE",
  "NV",
  "NH",
  "NJ",
  "NM",
  "NY",
  "NC",
  "ND",
  "OH",
  "OK",
  "OR",
  "PA",
  "RI",
  "SC",
  "SD",
  "TN",
  "TX",
  "UT",
  "VT",
  "VA",
  "WA",
  "WV",
  "WI",
  "WY",
];

export default function AddPatientModal({
  open,
  onClose,
  onCreated,
}: AddPatientModalProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [sex, setSex] = useState("");
  const [state, setState] = useState("TX");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [program, setProgram] = useState("Semaglutide Weight Loss Program");
  const [language, setLanguage] = useState<PatientLanguage>("en");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !dob.trim() ||
      !addressLine1.trim() ||
      !city.trim() ||
      !postalCode.trim() ||
      !mobile.trim()
    ) {
      setError("Complete all required fields before adding the patient.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPatient({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dob,
        state,
        sex: sex || undefined,
        mobile: mobile.trim(),
        email: email.trim() || undefined,
        program,
        language,
        address: {
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          state,
          postalCode: postalCode.trim(),
          countryCode: "US",
        },
      });

      onCreated?.(`Added ${created.name}.`);
      setFirstName("");
      setLastName("");
      setDob("");
      setSex("");
      setAddressLine1("");
      setCity("");
      setPostalCode("");
      setMobile("");
      setEmail("");
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not add patient.");
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-3 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-patient-title"
      ref={dialogRef}
    >
      <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-140 overflow-y-auto rounded-xl border border-border-soft bg-surface p-4 shadow-card sm:max-h-[calc(100dvh-2rem)] sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-panel pb-4">
          <div>
            <h2
              id="add-patient-title"
              className="text-lg font-semibold text-ink"
            >
              Add patient
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Add a patient and their address to your clinic
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            ref={closeButtonRef}
            aria-label="Close modal"
            className="grid size-8 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink"
          >
            <IconX className="size-4" stroke={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <div>
              <label
                htmlFor="first-name"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                First name <span className="text-danger">*</span>
              </label>
              <input
                id="first-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="last-name"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Last name <span className="text-danger">*</span>
              </label>
              <input
                id="last-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <div>
              <label
                htmlFor="dob"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Date of birth <span className="text-danger">*</span>
              </label>
              <input
                id="dob"
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="state"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                State <span className="text-danger">*</span>
              </label>
              <select
                id="state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              >
                {US_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <div>
              <label
                htmlFor="sex"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Sex
              </label>
              <select
                id="sex"
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              >
                <option value="">Prefer not to say</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-copy">Address</p>
            <div>
              <label
                htmlFor="address-line-1"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Street address <span className="text-danger">*</span>
              </label>
              <input
                id="address-line-1"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <div>
                <label
                  htmlFor="city"
                  className="mb-1.5 block text-xs font-semibold text-copy"
                >
                  City <span className="text-danger">*</span>
                </label>
                <input
                  id="city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="postal-code"
                  className="mb-1.5 block text-xs font-semibold text-copy"
                >
                  ZIP code <span className="text-danger">*</span>
                </label>
                <input
                  id="postal-code"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <div>
              <label
                htmlFor="mobile"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Mobile <span className="text-danger">*</span>
              </label>
              <input
                id="mobile"
                type="tel"
                required
                placeholder="(555) 000-0000"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink placeholder:text-subtle"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="program"
              className="mb-1.5 block text-xs font-semibold text-copy"
            >
              Program
            </label>
            <select
              id="program"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
            >
              <option value="Semaglutide Weight Loss Program">
                Semaglutide Weight Loss Program
              </option>
              <option value="Tirzepatide Program">Tirzepatide Program</option>
              <option value="Men's TRT Program">Men&apos;s TRT Program</option>
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-copy">
              Language
            </span>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                  language === "en"
                    ? "border-ink bg-portal-accent-soft/60 text-ink"
                    : "border-border-soft bg-surface text-copy hover:bg-panel/50"
                }`}
              >
                <input
                  type="radio"
                  name="language"
                  value="en"
                  checked={language === "en"}
                  onChange={() => setLanguage("en")}
                  className="accent-ink"
                />
                English
              </label>

              <label
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                  language === "es"
                    ? "border-ink bg-portal-accent-soft/60 text-ink"
                    : "border-border-soft bg-surface text-copy hover:bg-panel/50"
                }`}
              >
                <input
                  type="radio"
                  name="language"
                  value="es"
                  checked={language === "es"}
                  onChange={() => setLanguage("es")}
                  className="accent-ink"
                />
                Español
              </label>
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
              disabled={submitting}
              className="h-10 rounded-md bg-ink px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Adding patient..." : "Add patient"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
