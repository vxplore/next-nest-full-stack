"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { IconCheck, IconUpload } from "@tabler/icons-react";

const steps = [
  "Basics",
  "Model",
  "Providers",
  "Pricing & pharmacies",
  "Billing",
  "Review & go live",
];

const draftStorageKey = "super-admin:add-clinic:draft";

type ClinicDraft = {
  clinicName: string;
  identifier: string;
  website: string;
  timezone: string;
  logoName: string;
  iconName: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  careModel: string;
  providerName: string;
  providerEmail: string;
  pharmacy: string;
  pharmacyLocation: string;
  pricingPlan: string;
  billingContact: string;
  billingEmail: string;
  billingCycle: string;
};

const initialDraft: ClinicDraft = {
  clinicName: "",
  identifier: "",
  website: "",
  timezone: "America/New_York",
  logoName: "",
  iconName: "",
  street: "",
  city: "",
  state: "",
  zip: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  careModel: "",
  providerName: "",
  providerEmail: "",
  pharmacy: "",
  pharmacyLocation: "",
  pricingPlan: "",
  billingContact: "",
  billingEmail: "",
  billingCycle: "Monthly",
};

function readDraft(raw: string): Partial<ClinicDraft> {
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }

  const stored = parsed as Record<string, unknown>;
  const draft: Partial<ClinicDraft> = {};
  for (const key of Object.keys(initialDraft) as (keyof ClinicDraft)[]) {
    if (typeof stored[key] === "string") {
      draft[key] = stored[key];
    }
  }
  return draft;
}

function Field({
  label,
  name,
  value,
  onChange,
  required = false,
  placeholder,
  type = "text",
  hint,
}: {
  label: string;
  name: keyof ClinicDraft;
  value: string;
  onChange: (name: keyof ClinicDraft, value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <label className="block min-w-0 text-xs font-medium text-copy">
      {label}
      {required && <span className="ml-1 text-danger">*</span>}
      <input
        className="mt-1 h-9 w-full rounded-md border border-border bg-surface px-3 text-sm font-normal text-foreground outline-none transition placeholder:text-subtle focus:border-primary focus:ring-2 focus:ring-primary/15"
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(name, event.currentTarget.value)}
        placeholder={placeholder}
        required={required}
      />
      {hint && (
        <span className="mt-1 block text-[11px] text-muted">{hint}</span>
      )}
    </label>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-muted">{description}</p>
        )}
      </div>
      <div className="grid gap-4 p-4">{children}</div>
    </section>
  );
}

function UploadField({
  label,
  description,
  value,
  onChange,
  accept,
}: {
  label: string;
  description: string;
  value: string;
  onChange: (fileName: string) => void;
  accept: string;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-copy">{label}</p>
      <div className="flex min-h-16.5 items-center gap-3 rounded-md border border-dashed border-border bg-background p-2">
        <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded border border-border bg-surface text-xs font-semibold text-primary">
          {value ? value.slice(0, 10) : "+"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-foreground">
            {value || "No file yet"}
          </span>
          <span className="mt-0.5 block text-[11px] text-muted">
            {description}
          </span>
        </span>
        <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface px-3 text-xs font-medium text-primary hover:bg-background">
          <IconUpload size={14} aria-hidden="true" />
          Upload
          <input
            type="file"
            accept={accept}
            className="sr-only"
            onChange={(event) =>
              onChange(event.currentTarget.files?.[0]?.name ?? "")
            }
          />
        </label>
      </div>
    </div>
  );
}

export default function AddClinicPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<ClinicDraft>(initialDraft);
  const [currentStep, setCurrentStep] = useState(1);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftStatus, setDraftStatus] = useState("Loading saved draft...");
  const [isPreviewComplete, setIsPreviewComplete] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(draftStorageKey);
      if (saved) setDraft({ ...initialDraft, ...readDraft(saved) });
      setDraftStatus(saved ? "Draft saved in this browser" : "Draft is ready");
    } catch {
      setDraftStatus("Draft storage is unavailable in this browser");
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;

    try {
      window.sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
      setDraftStatus("Draft saved in this browser");
    } catch {
      setDraftStatus("Draft storage is unavailable in this browser");
    }
  }, [draft, draftLoaded]);

  function updateField(name: keyof ClinicDraft, value: string) {
    setDraft((current) => ({ ...current, [name]: value }));
  }

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCurrentStep((step) => Math.min(step + 1, steps.length - 1));
    setIsPreviewComplete(false);
  }

  function handleBack() {
    setCurrentStep((step) => Math.max(step - 1, 0));
    setIsPreviewComplete(false);
  }

  const selectClass =
    "mt-1 h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <div className="mx-auto w-full max-w-375 pb-5">
      {/* <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Link
              href="/super-admin/center"
              className="font-semibold text-link hover:underline"
            >
              ‹ Clinics
            </Link>
            <span aria-hidden="true">·</span>
            <span>Platform admin › Network › Clinics</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-xl font-bold text-primary">Add clinic</h1>
            <p className="text-sm text-muted">
              Set up a new InspirelyMD clinic
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => router.push("/super-admin/center")}
          className="h-9 rounded-md border border-border bg-surface px-4 text-xs font-semibold text-primary transition hover:bg-background"
        >
          Save &amp; exit
        </button>
      </div> */}

      <nav
        aria-label="Clinic setup steps"
        className="mb-4 overflow-x-auto rounded-lg border border-border bg-surface p-3"
      >
        <ol className="grid min-w-190 grid-cols-6 gap-2">
          {steps.map((step, index) => {
            const isCurrent = currentStep === index;
            const isComplete = currentStep > index;

            return (
              <li key={step}>
                <button
                  type="button"
                  disabled={index > currentStep}
                  onClick={() => setCurrentStep(index)}
                  aria-current={isCurrent ? "step" : undefined}
                  className="flex w-full items-center gap-2 text-left disabled:cursor-not-allowed"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                      isCurrent
                        ? "border-primary bg-primary text-primary-foreground"
                        : isComplete
                          ? "border-success bg-success text-white"
                          : "border-border bg-surface text-muted"
                    }`}
                  >
                    {isComplete ? <IconCheck size={14} /> : index + 1}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block truncate text-xs font-semibold ${
                        isCurrent ? "text-primary" : "text-copy"
                      }`}
                    >
                      {step}
                    </span>
                    <span className="block text-[10px] text-muted">
                      {isCurrent
                        ? "In progress"
                        : isComplete
                          ? "Complete"
                          : "To do"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        onSubmit={handleNext}
        className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_294px]"
      >
        <div className="grid min-w-0 gap-4">
          {currentStep === 0 && (
            <>
              <Section title="Clinic">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Clinic name"
                    name="clinicName"
                    value={draft.clinicName}
                    onChange={updateField}
                    placeholder="e.g. Coastal Renew MedSpa"
                    required
                  />
                  <Field
                    label="Identifier"
                    name="identifier"
                    value={draft.identifier}
                    onChange={updateField}
                    placeholder="e.g. CRM-0059"
                    required
                    hint="Used in order IDs, URLs and reports. Choose a unique identifier."
                  />
                  <Field
                    label="Website"
                    name="website"
                    value={draft.website}
                    onChange={updateField}
                    placeholder="clinic.example"
                    type="url"
                  />
                  <label className="block text-xs font-medium text-copy">
                    Time zone <span className="ml-1 text-danger">*</span>
                    <select
                      className={selectClass}
                      value={draft.timezone}
                      onChange={(event) =>
                        updateField("timezone", event.currentTarget.value)
                      }
                    >
                      <option value="America/New_York">
                        America/New_York (Eastern)
                      </option>
                      <option value="America/Chicago">
                        America/Chicago (Central)
                      </option>
                      <option value="America/Denver">
                        America/Denver (Mountain)
                      </option>
                      <option value="America/Los_Angeles">
                        America/Los_Angeles (Pacific)
                      </option>
                      <option value="Asia/Kolkata">Asia/Kolkata</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </label>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <UploadField
                    label="Logo"
                    description="SVG or PNG, at least 400 × 120 px. Used in storefront, emails and invoices."
                    value={draft.logoName}
                    onChange={(value) => updateField("logoName", value)}
                    accept="image/png,image/svg+xml"
                  />
                  <UploadField
                    label="Icon"
                    description="Square PNG, 512 × 512 px. Used as the favicon and app icon."
                    value={draft.iconName}
                    onChange={(value) => updateField("iconName", value)}
                    accept="image/png"
                  />
                </div>
              </Section>

              <Section title="Address">
                <div className="grid gap-4 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <Field
                      label="Street"
                      name="street"
                      value={draft.street}
                      onChange={updateField}
                      placeholder="Street address"
                      required
                    />
                  </div>
                  <div className="md:col-span-3">
                    <Field
                      label="City"
                      name="city"
                      value={draft.city}
                      onChange={updateField}
                      placeholder="City"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Field
                      label="State"
                      name="state"
                      value={draft.state}
                      onChange={updateField}
                      placeholder="State"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Field
                      label="ZIP"
                      name="zip"
                      value={draft.zip}
                      onChange={updateField}
                      placeholder="ZIP code"
                      required
                    />
                  </div>
                </div>
              </Section>

              <Section
                title="Main contact"
                description="Gets onboarding emails and becomes the first clinic admin."
              >
                <div className="grid gap-4 md:grid-cols-3">
                  <Field
                    label="Name"
                    name="contactName"
                    value={draft.contactName}
                    onChange={updateField}
                    placeholder="Contact name"
                    required
                  />
                  <Field
                    label="Email"
                    name="contactEmail"
                    value={draft.contactEmail}
                    onChange={updateField}
                    placeholder="name@clinic.com"
                    type="email"
                    required
                  />
                  <Field
                    label="Phone"
                    name="contactPhone"
                    value={draft.contactPhone}
                    onChange={updateField}
                    placeholder="(555) 381-2204"
                    type="tel"
                  />
                </div>
              </Section>
            </>
          )}

          {currentStep === 1 && (
            <Section
              title="Clinic model"
              description="Choose the operating model that best describes this clinic."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Primary care", "Ongoing, general healthcare services"],
                  ["Specialty care", "Focused care for a specific specialty"],
                  ["Med spa", "Aesthetic and wellness services"],
                  ["Virtual care", "Care delivered primarily online"],
                ].map(([model, description]) => (
                  <label
                    key={model}
                    className={`flex cursor-pointer gap-3 rounded-lg border p-4 transition ${
                      draft.careModel === model
                        ? "border-primary bg-primary-soft"
                        : "border-border hover:border-primary"
                    }`}
                  >
                    <input
                      type="radio"
                      name="careModel"
                      value={model}
                      checked={draft.careModel === model}
                      onChange={(event) =>
                        updateField("careModel", event.currentTarget.value)
                      }
                      required
                      className="mt-0.5 accent-primary"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-primary">
                        {model}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </Section>
          )}

          {currentStep === 2 && (
            <Section
              title="Primary provider"
              description="Add the first provider for this clinic. You can invite more providers later."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Provider name"
                  name="providerName"
                  value={draft.providerName}
                  onChange={updateField}
                  placeholder="Provider full name"
                  required
                />
                <Field
                  label="Provider email"
                  name="providerEmail"
                  value={draft.providerEmail}
                  onChange={updateField}
                  placeholder="provider@clinic.com"
                  type="email"
                  required
                />
              </div>
            </Section>
          )}

          {currentStep === 3 && (
            <Section
              title="Pricing & pharmacies"
              description="Set the initial pricing plan and pharmacy routing for this clinic."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block text-xs font-medium text-copy">
                  Pricing plan
                  <select
                    className={selectClass}
                    value={draft.pricingPlan}
                    onChange={(event) =>
                      updateField("pricingPlan", event.currentTarget.value)
                    }
                    required
                  >
                    <option value="">Select a pricing plan</option>
                    <option value="Standard">Standard</option>
                    <option value="Growth">Growth</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-copy">
                  Preferred pharmacy
                  <select
                    className={selectClass}
                    value={draft.pharmacy}
                    onChange={(event) =>
                      updateField("pharmacy", event.currentTarget.value)
                    }
                    required
                  >
                    <option value="">Select a pharmacy</option>
                    <option value="Clinic choice">Clinic choice</option>
                    <option value="Network pharmacy">Network pharmacy</option>
                  </select>
                </label>
                <Field
                  label="Pharmacy location or routing notes"
                  name="pharmacyLocation"
                  value={draft.pharmacyLocation}
                  onChange={updateField}
                  placeholder="Optional location or routing details"
                />
              </div>
            </Section>
          )}

          {currentStep === 4 && (
            <Section
              title="Billing details"
              description="Choose how invoices should be addressed. Billing can be updated later."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Billing contact"
                  name="billingContact"
                  value={draft.billingContact}
                  onChange={updateField}
                  placeholder="Billing contact name"
                  required
                />
                <Field
                  label="Billing email"
                  name="billingEmail"
                  value={draft.billingEmail}
                  onChange={updateField}
                  placeholder="billing@clinic.com"
                  type="email"
                  required
                />
                <label className="block text-xs font-medium text-copy">
                  Billing cycle
                  <select
                    className={selectClass}
                    value={draft.billingCycle}
                    onChange={(event) =>
                      updateField("billingCycle", event.currentTarget.value)
                    }
                  >
                    <option>Monthly</option>
                    <option>Annual</option>
                  </select>
                </label>
              </div>
            </Section>
          )}

          {currentStep === 5 && (
            <Section
              title="Review clinic setup"
              description="Review the details below before finishing this frontend preview."
            >
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {[
                  ["Clinic", draft.clinicName],
                  ["Identifier", draft.identifier],
                  ["Website", draft.website],
                  ["Time zone", draft.timezone],
                  [
                    "Address",
                    [draft.street, draft.city, draft.state, draft.zip]
                      .filter(Boolean)
                      .join(", "),
                  ],
                  ["Main contact", draft.contactName],
                  ["Contact email", draft.contactEmail],
                  ["Care model", draft.careModel],
                  ["Provider", draft.providerName],
                  ["Pricing plan", draft.pricingPlan],
                  ["Pharmacy", draft.pharmacy],
                  ["Billing contact", draft.billingContact],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-border pb-2">
                    <p className="text-xs text-muted">{label}</p>
                    <p className="mt-1 wrap-break-word text-sm font-medium text-foreground">
                      {value || "Not provided"}
                    </p>
                  </div>
                ))}
              </div>
              {isPreviewComplete && (
                <p
                  role="status"
                  className="rounded-md border border-info bg-info-soft p-3 text-sm text-foreground"
                >
                  Frontend preview complete. No clinic data was sent to a
                  backend.
                </p>
              )}
            </Section>
          )}
        </div>

        <aside className="grid gap-4">
          <section className="rounded-lg border border-primary/20 bg-primary-soft p-4">
            <p className="text-xs font-semibold text-primary">
              Step {currentStep + 1} of {steps.length} · {steps[currentStep]}
            </p>
            <p className="mt-1 text-xs leading-5 text-copy">
              {draftStatus}. Your draft stays in this browser and is not sent to
              the server.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {currentStep > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="h-8 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-primary hover:bg-background"
                >
                  Back
                </button>
              )}
              {currentStep < steps.length - 1 ? (
                <button
                  type="submit"
                  className="h-8 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  Next: {steps[currentStep + 1]}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPreviewComplete(true)}
                  className="h-8 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  Finish preview
                </button>
              )}
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-border bg-surface">
            <h2 className="border-b border-border px-4 py-3 text-sm font-semibold text-primary">
              Why this matters
            </h2>
            <p className="p-4 text-xs leading-5 text-muted">
              The clinic identifier appears in order IDs, URLs and reports. It
              should be unique and is difficult to change after a clinic goes
              live.
            </p>
          </section>
        </aside>
      </form>
    </div>
  );
}
