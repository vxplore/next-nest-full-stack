"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@tabler/icons-react";
import { createPatient } from "../../../lib/api/clinic/patients";
import { fetchProducts } from "../../../lib/api/clinic/products";
import { getCountries, type CountryDetail } from "../../../lib/api/countries";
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
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [state, setState] = useState("TX");
  const [countryCode, setCountryCode] = useState("US");
  const [countries, setCountries] = useState<CountryDetail[]>([]);
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [program, setProgram] = useState("");
  const [programOptions, setProgramOptions] = useState<
    Array<{ uid: string; title: string }>
  >([]);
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

    const controller = new AbortController();
    getCountries()
      .then((data) => setCountries(data))
      .catch(() => {});

    fetchProducts(
      {
        page: 1,
        limit: 100,
        tab: "products",
        category: "All",
        storefront: "Any",
        readiness: "Any",
        search: "",
      },
      controller.signal,
    )
      .then((res) => {
        const items = (res.data ?? []).map((item) => ({
          uid: item.id,
          title: item.name,
        }));
        setProgramOptions(items);
        if (items.length > 0 && !program) {
          setProgram(items[0].title);
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      controller.abort();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      !name.trim() ||
      !addressLine1.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setError("Complete all required fields before adding the patient.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPatient({
        name: name.trim(),
        dob: dob || undefined,
        state,
        gender: gender || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        program,
        language,
        address: {
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          state,
          postalCode: postalCode.trim(),
          countryCode: countryCode as "US",
        },
      });

      onCreated?.(`Added ${created.name}.`);
      setName("");
      setDob("");
      setGender("");
      setAddressLine1("");
      setCity("");
      setPostalCode("");
      setPhone("");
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
          <div>
            <div>
              <label
                htmlFor="patient-name"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Name <span className="text-danger">*</span>
              </label>
              <input
                id="patient-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                Date of birth
              </label>
              <input
                id="dob"
                type="date"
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
                htmlFor="gender"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Gender
              </label>
              <select
                id="gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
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
                htmlFor="phone"
                className="mb-1.5 block text-xs font-semibold text-copy"
              >
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="(555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
              htmlFor="countryCode"
              className="mb-1.5 block text-xs font-semibold text-copy"
            >
              Country
            </label>
            <select
              id="countryCode"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
            >
              {countries.length === 0 ? (
                <option value="US">United States (US)</option>
              ) : (
                countries.map((c) => (
                  <option key={c.iso2} value={c.iso2}>
                    {c.name} ({c.iso2})
                  </option>
                ))
              )}
            </select>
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
              {programOptions.length === 0 ? (
                <option value="">No programs available</option>
              ) : (
                programOptions.map((item) => (
                  <option key={item.uid} value={item.title}>
                    {item.title}
                  </option>
                ))
              )}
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
