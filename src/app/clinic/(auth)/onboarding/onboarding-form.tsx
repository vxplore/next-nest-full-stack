"use client";

import {
  useState,
  useRef,
  type FormEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import BrandLogo from "../../../../components/brand-logo";
import {
  sendClinicOnboardingOtps,
  submitClinicOnboarding,
  verifyClinicOnboardingOtps,
} from "../../../../lib/api/clinic/onboarding";
import { portalTheme } from "../../../../styles/portal-theme";
import { toast } from "@/components/commons/toast-message";

type OnboardingDetails = {
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  organizationName: string;
  initialCenterName: string;
  initialCenterAddress: string;
  initialCenterPhone: string;
  initialCenterTimezone: string;
  password: string;
};

type SubmittedApplication = {
  uid: string;
  status: "PENDING";
  centralAccountUid: string;
  organizationUid: string;
  centerUid: string;
  ownerUserUid: string;
};

const OTP_LENGTH = 6;

const steps = [
  { title: "Owner contact", description: "Name, email, and mobile number" },
  { title: "Verify OTP", description: "6-digit email and mobile codes" },
  {
    title: "Clinic details",
    description: "Organization, center, and password",
  },
  { title: "Review", description: "Confirm before submitting" },
];

const initialDetails: OnboardingDetails = {
  ownerName: "",
  ownerEmail: "",
  ownerPhone: "",
  organizationName: "",
  initialCenterName: "",
  initialCenterAddress: "",
  initialCenterPhone: "",
  initialCenterTimezone: "Asia/Kolkata",
  password: "",
};

const emptyOtp = () => Array<string>(OTP_LENGTH).fill("");

export default function OnboardingForm() {
  const [details, setDetails] = useState<OnboardingDetails>(initialDetails);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [application, setApplication] = useState<SubmittedApplication | null>(
    null,
  );

  // OTP state
  const [emailOtp, setEmailOtp] = useState<string[]>(emptyOtp);
  const [phoneOtp, setPhoneOtp] = useState<string[]>(emptyOtp);
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const isOtpVerified = emailVerified && phoneVerified;

  function updateField(field: keyof OnboardingDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));

    // Require re-verification if contact details change after sending/verifying OTPs
    if (field === "ownerEmail") {
      setEmailVerified(false);
      setEmailOtp(emptyOtp());
      setVerificationToken("");
    }
    if (field === "ownerPhone") {
      setPhoneVerified(false);
      setPhoneOtp(emptyOtp());
      setVerificationToken("");
    }
  }

  async function sendOtps(): Promise<boolean> {
    setError("");
    setNotice("");
    setIsSendingOtp(true);
    setEmailVerified(false);
    setPhoneVerified(false);
    setEmailOtp(emptyOtp());
    setPhoneOtp(emptyOtp());
    setVerificationToken("");

    try {
      const response = await sendClinicOnboardingOtps({
        email: details.ownerEmail,
        phone: details.ownerPhone,
      });
      if (!response.emailSent || !response.phoneSent) {
        throw new Error("Unable to generate both verification codes.");
      }
      setNotice(
        "Verification codes generated. Check the server terminal for both codes.",
      );
      toast.success("Verification OTPs sent to email and mobile number.");
      return true;
    } catch (otpError) {
      setError(
        otpError instanceof Error
          ? otpError.message
          : "Couldn't send verification codes. Please try again.",
      );
      toast.error(
        otpError instanceof Error
          ? otpError.message
          : "Couldn't send verification codes. Please try again.",
      );
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  }

  async function handleOwnerContinue() {
    setError("");
    setNotice("");

    const email = details.ownerEmail.trim();
    const phone = details.ownerPhone.trim();

    if (!details.ownerName.trim()) {
      setError("Enter the owner's name to continue.");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid owner email address to continue.");
      return;
    }
    if (!phone || phone.replace(/\D/g, "").length < 7) {
      setError("Enter a valid mobile number to receive the OTP.");
      return;
    }

    if (isOtpVerified) {
      setStep(2);
      return;
    }

    if (await sendOtps()) {
      setStep(1);
    }
  }

  async function verifyOtps() {
    setError("");
    setNotice("");

    const emailCode = emailOtp.join("");
    const phoneCode = phoneOtp.join("");

    if (emailCode.length !== OTP_LENGTH || phoneCode.length !== OTP_LENGTH) {
      setError("Enter both 6-digit OTP codes to verify.");
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const response = await verifyClinicOnboardingOtps({
        email: details.ownerEmail,
        emailOtp: emailCode,
        phone: details.ownerPhone,
        phoneOtp: phoneCode,
      });
      if (
        !response.emailVerified ||
        !response.phoneVerified ||
        !response.verificationToken
      ) {
        throw new Error("Unable to verify both OTP codes. Please try again.");
      }
      setEmailVerified(response.emailVerified);
      setPhoneVerified(response.phoneVerified);
      setVerificationToken(response.verificationToken);
      setNotice("Email and mobile number verified.");
      setStep(2);
      toast.success("Email and mobile number verified.");
    } catch (verifyError) {
      setError(
        verifyError instanceof Error
          ? verifyError.message
          : "Invalid or expired OTP. Please check both codes and try again.",
      );
      toast.error(
        verifyError instanceof Error
          ? verifyError.message
          : "Invalid or expired OTP. Please check both codes and try again.",
      );
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  function continueFromClinicDetails() {
    setError("");

    if (!isOtpVerified) {
      setError("Verify both email and mobile OTPs before continuing.");
      setStep(1);
      return;
    }

    if (!details.organizationName.trim() || !details.initialCenterName.trim()) {
      setError(
        "Enter the organization name and first clinic or center name to continue.",
      );
      return;
    }

    if (details.password.length < 12) {
      setError("Choose a password with at least 12 characters.");
      return;
    }

    setStep(3);
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!isOtpVerified || !verificationToken) {
      setError("Complete email and mobile OTP verification before submitting.");
      setStep(1);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await submitClinicOnboarding({
        ...details,
        ownerEmail: details.ownerEmail.trim().toLowerCase(),
        ownerPhone: details.ownerPhone.trim(),
        verificationToken,
      });
      setApplication(response);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "We couldn't submit your application. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (application) {
    return (
      <div
        className={`flex min-h-screen flex-col bg-panel/40 text-ink ${portalTheme.clinic}`}
        data-portal="clinic"
      >
        <Header />
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <section
            className="w-full max-w-[540px] rounded-xl border border-border-soft bg-surface p-8 shadow-card max-sm:p-6"
            aria-live="polite"
          >
            <div
              className="mb-5 grid size-11 place-items-center rounded-full bg-primary text-lg font-semibold text-white"
              aria-hidden="true"
            >
              ✓
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-primary">
              Application received
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink">
              Thank you for choosing InspirelyMD.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">
              Your central account, organization, center, and owner login have
              been created in PENDING status. An administrator must approve them
              before sign-in or workspace access is enabled. No session has been
              started.
            </p>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-border-soft bg-primary-soft/60 px-4 py-3 text-xs max-sm:flex-col max-sm:items-start">
              <span className="text-muted">Application reference</span>
              <strong className="font-mono text-ink">{application.uid}</strong>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-muted">
              <span>
                Status:{" "}
                <strong className="capitalize text-ink">
                  {application.status.toLowerCase()}
                </strong>
              </span>
              <Link
                href="/clinic/login"
                className="font-semibold text-primary hover:underline"
              >
                Go to clinic sign in →
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-panel/40 text-ink ${portalTheme.clinic}`}
      data-portal="clinic"
    >
      <Header />

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-6 py-10 max-md:px-4 max-md:py-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border-soft pb-6">
          <div className="max-w-[620px]">
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-primary">
              Clinic network
            </p>
            <h1 className="mt-1.5 text-[clamp(26px,3.2vw,34px)] font-semibold leading-tight tracking-tight text-ink">
              Bring your clinic into better care.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Verify your contact details first, then complete your organization
              and initial center setup for admin review.
            </p>
          </div>
          <p className="text-xs text-muted">
            Already approved?{" "}
            <Link
              href="/clinic/login"
              className="font-semibold text-ink underline underline-offset-4 hover:text-primary"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-[260px_minmax(0,1fr)] items-start gap-6 max-md:grid-cols-1">
          <aside className="rounded-xl border border-border-soft bg-surface p-3 max-md:p-2">
            <nav
              aria-label="Onboarding progress"
              className="grid gap-1 max-md:grid-cols-4"
            >
              {steps.map((item, index) => {
                const isComplete = index === 1 ? isOtpVerified : index < step;
                const isCurrent = index === step;
                const canJump =
                  !isSubmitting &&
                  (index <= step || (index === 2 && isOtpVerified));

                return (
                  <button
                    key={item.title}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setStep(index);
                    }}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors max-md:flex-col max-md:items-center max-md:gap-1.5 max-md:px-2 max-md:text-center ${
                      isCurrent
                        ? "bg-primary-soft text-ink"
                        : canJump
                          ? "text-copy hover:bg-panel/70"
                          : "cursor-default text-subtle"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold ${
                        isCurrent
                          ? "border-primary bg-primary text-white"
                          : isComplete
                            ? "border-primary/40 bg-surface text-primary"
                            : "border-border bg-surface text-muted"
                      }`}
                    >
                      {isComplete ? "✓" : index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold leading-snug">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-muted max-md:hidden">
                        {item.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <form
            onSubmit={submitApplication}
            className="rounded-xl border border-border-soft bg-surface shadow-card"
          >
            <div className="border-b border-border-soft px-7 py-5 max-sm:px-5">
              <span className="text-[11px] font-bold uppercase tracking-[1.1px] text-primary">
                Step {step + 1} of {steps.length}
              </span>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">
                {steps[step].title}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {steps[step].description}
              </p>
            </div>

            <div className="px-7 py-6 max-sm:px-5">
              {step === 0 && (
                <div className="grid gap-4">
                  <Field
                    id="ownerName"
                    label="Owner or primary contact"
                    placeholder="Full name"
                    value={details.ownerName}
                    onChange={(value) => updateField("ownerName", value)}
                    required
                  />
                  <Field
                    id="ownerEmail"
                    label="Owner email"
                    type="email"
                    placeholder="name@clinic.com"
                    value={details.ownerEmail}
                    onChange={(value) => updateField("ownerEmail", value)}
                    required
                  />
                  <Field
                    id="ownerPhone"
                    label="Mobile number"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={details.ownerPhone}
                    onChange={(value) => updateField("ownerPhone", value)}
                    required
                  />
                  <p className="text-[11px] leading-relaxed text-muted">
                    We will send a 6-digit OTP to both your email and mobile
                    number on the next step.
                  </p>
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-6">
                  <OtpBoxGroup
                    idPrefix="email-otp"
                    label="Email OTP"
                    target={details.ownerEmail}
                    values={emailOtp}
                    verified={emailVerified}
                    onChange={(next) => {
                      setEmailOtp(next);
                      setEmailVerified(false);
                    }}
                  />

                  <OtpBoxGroup
                    idPrefix="mobile-otp"
                    label="Mobile OTP"
                    target={details.ownerPhone}
                    values={phoneOtp}
                    verified={phoneVerified}
                    onChange={(next) => {
                      setPhoneOtp(next);
                      setPhoneVerified(false);
                    }}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      disabled={isSendingOtp || isVerifyingOtp}
                      onClick={sendOtps}
                      className="text-xs font-semibold text-primary hover:underline disabled:opacity-60"
                    >
                      {isSendingOtp ? "Sending OTPs…" : "Resend both OTPs"}
                    </button>
                    <button
                      type="button"
                      disabled={isVerifyingOtp || isSendingOtp}
                      onClick={verifyOtps}
                      className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
                    >
                      {isVerifyingOtp ? "Verifying…" : "Verify & continue"}
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-soft/50 px-3.5 py-2.5 text-xs">
                    <span className="text-copy">
                      Verified: <strong>{details.ownerEmail}</strong> ·{" "}
                      <strong>{details.ownerPhone}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(0)}
                      className="font-semibold text-primary hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  <Field
                    id="organizationName"
                    label="Organization name"
                    placeholder="e.g. Wellness Texas"
                    value={details.organizationName}
                    onChange={(value) => updateField("organizationName", value)}
                    required
                  />
                  <Field
                    id="initialCenterName"
                    label="First clinic or center"
                    placeholder="e.g. Hurst Clinic"
                    value={details.initialCenterName}
                    onChange={(value) =>
                      updateField("initialCenterName", value)
                    }
                    required
                  />
                  <Field
                    id="initialCenterAddress"
                    label="Center address"
                    hint="Optional"
                    placeholder="Street address, city, state, postal code"
                    value={details.initialCenterAddress}
                    onChange={(value) =>
                      updateField("initialCenterAddress", value)
                    }
                  />
                  <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
                    <Field
                      id="initialCenterPhone"
                      label="Center phone"
                      hint="Optional"
                      type="tel"
                      placeholder="+91 40 0000 0000"
                      value={details.initialCenterPhone}
                      onChange={(value) =>
                        updateField("initialCenterPhone", value)
                      }
                    />
                    <Field
                      id="initialCenterTimezone"
                      label="Center timezone"
                      placeholder="Asia/Kolkata"
                      value={details.initialCenterTimezone}
                      onChange={(value) =>
                        updateField("initialCenterTimezone", value)
                      }
                    />
                  </div>
                  <Field
                    id="password"
                    label="Initial password"
                    type="password"
                    placeholder="At least 12 characters"
                    value={details.password}
                    onChange={(value) => updateField("password", value)}
                    required
                  />
                  <p className="-mt-2 text-[11px] leading-relaxed text-muted">
                    This password is stored as a secure hash. It cannot be used
                    until an administrator approves the account.
                  </p>
                </div>
              )}

              {step === 3 && (
                <div>
                  <dl className="divide-y divide-border-soft rounded-lg border border-border-soft bg-panel/30 px-4">
                    <ReviewRow
                      label="Owner or primary contact"
                      value={details.ownerName}
                    />
                    <ReviewRow label="Owner email" value={details.ownerEmail} />
                    <ReviewRow
                      label="Mobile number"
                      value={details.ownerPhone}
                    />
                    <ReviewRow
                      label="OTP verification"
                      value={
                        isOtpVerified
                          ? "Email & mobile verified"
                          : "Not verified"
                      }
                    />
                    <ReviewRow
                      label="Organization"
                      value={details.organizationName}
                    />
                    <ReviewRow
                      label="First clinic or center"
                      value={details.initialCenterName}
                    />
                    <ReviewRow
                      label="Center address"
                      value={details.initialCenterAddress || "Not provided"}
                    />
                    <ReviewRow
                      label="Center phone"
                      value={details.initialCenterPhone || "Not provided"}
                    />
                    <ReviewRow
                      label="Center timezone"
                      value={details.initialCenterTimezone || "Asia/Kolkata"}
                    />
                    <ReviewRow label="Initial password" value="Set (hidden)" />
                  </dl>
                  <p className="mt-4 rounded-lg border border-primary/20 bg-primary-soft/60 px-3.5 py-2.5 text-xs leading-relaxed text-copy">
                    Submitting creates the account, organization, initial
                    center, and owner login in PENDING status. None can be used
                    until an administrator approves the onboarding.
                  </p>
                </div>
              )}

              {notice && !error && (
                <p
                  role="status"
                  className="mt-4 rounded-lg border border-primary/25 bg-primary-soft/50 px-3.5 py-2.5 text-xs font-medium text-ink"
                >
                  {notice}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-xs font-medium text-danger"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-b-xl border-t border-border-soft bg-panel/30 px-7 py-4 max-sm:px-5">
              {step > 0 ? (
                <button
                  type="button"
                  disabled={isSubmitting || isVerifyingOtp}
                  onClick={() => {
                    setError("");
                    setNotice("");
                    setStep((current) => current - 1);
                  }}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-semibold text-copy transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Back
                </button>
              ) : (
                <span className="text-[11px] text-subtle">
                  * Required fields
                </span>
              )}

              {step === 0 && (
                <button
                  type="button"
                  disabled={isSendingOtp}
                  onClick={handleOwnerContinue}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:opacity-70"
                >
                  {isSendingOtp ? "Sending OTPs…" : "Send OTP & continue"}
                  {!isSendingOtp && <span aria-hidden="true">→</span>}
                </button>
              )}

              {step === 1 && (
                <button
                  type="button"
                  disabled={isVerifyingOtp || isSendingOtp}
                  onClick={verifyOtps}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:opacity-70"
                >
                  {isVerifyingOtp ? "Verifying…" : "Verify OTPs"}
                  {!isVerifyingOtp && <span aria-hidden="true">→</span>}
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  onClick={continueFromClinicDetails}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                >
                  Continue
                  <span aria-hidden="true">→</span>
                </button>
              )}

              {step === 3 && (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-wait disabled:opacity-70"
                >
                  {isSubmitting ? "Submitting…" : "Submit application"}
                  {!isSubmitting && <span aria-hidden="true">→</span>}
                </button>
              )}
            </div>
          </form>
        </div>

        <p className="mt-4 text-[11px] text-subtle md:pl-[284px]">
          Login and workspace access remain disabled while your onboarding is
          pending review.
        </p>
      </main>
    </div>
  );
}

function OtpBoxGroup({
  idPrefix,
  label,
  target,
  values,
  verified,
  onChange,
}: {
  idPrefix: string;
  label: string;
  target: string;
  values: string[];
  verified: boolean;
  onChange: (next: string[]) => void;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  function handleDigitChange(index: number, raw: string) {
    const digits = raw.replace(/\D/g, "");
    const next = [...values];

    if (digits.length > 1) {
      for (let i = 0; i < OTP_LENGTH; i += 1) {
        next[i] = digits[i] ?? "";
      }
      onChange(next);
      const focusIdx = Math.min(digits.length, OTP_LENGTH - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    next[index] = digits;
    onChange(next);

    if (digits && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Backspace" && !values[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    const next = emptyOtp();
    for (let i = 0; i < OTP_LENGTH; i += 1) {
      next[i] = pasted[i] ?? "";
    }
    onChange(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputsRef.current[focusIdx]?.focus();
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={`${idPrefix}-0`} className="font-semibold text-copy">
          {label} <span className="font-normal text-muted">({target})</span>
        </label>
        {verified && (
          <span className="font-semibold text-primary">Verified ✓</span>
        )}
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2 max-w-[340px]">
        {values.map((digit, idx) => (
          <input
            key={`${idPrefix}-${idx}`}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            id={`${idPrefix}-${idx}`}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? "one-time-code" : "off"}
            maxLength={OTP_LENGTH}
            value={digit}
            aria-label={`${label} digit ${idx + 1}`}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className="h-11 w-full rounded-md border border-border bg-surface text-center font-mono text-base font-semibold text-ink transition-colors focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link sm:h-12"
          />
        ))}
      </div>
    </div>
  );
}

function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-[6vw]">
      <Link
        href="/"
        aria-label="InspirelyMD home"
        className="inline-flex items-center gap-2.5"
      >
        <BrandLogo />
      </Link>
      <div className="flex items-center gap-3 text-xs sm:gap-4">
        <span className="hidden font-semibold text-muted sm:inline">
          Clinic onboarding
        </span>
        <Link
          href="/clinic/login"
          className="rounded-md border border-border-soft px-3 py-1.5 font-semibold text-copy hover:bg-panel"
        >
          Sign in
        </Link>
      </div>
    </header>
  );
}

function Field({
  id,
  label,
  hint,
  type = "text",
  placeholder,
  value,
  onChange,
  required = false,
}: {
  id: string;
  label: string;
  hint?: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={id}
        className="flex items-center gap-2 text-xs font-semibold text-copy"
      >
        <span>
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
        {hint && (
          <span className="text-[11px] font-normal text-subtle">{hint}</span>
        )}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        autoComplete={
          id === "ownerEmail"
            ? "email"
            : id === "ownerPhone"
              ? "tel"
              : id === "password"
                ? "new-password"
                : undefined
        }
        minLength={id === "password" ? 12 : undefined}
        maxLength={id === "password" ? 72 : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-subtle transition-colors focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
      />
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3 text-xs max-sm:flex-col max-sm:gap-1">
      <dt className="text-muted">{label}</dt>
      <dd className="max-w-[65%] break-words text-right font-semibold text-ink max-sm:max-w-full max-sm:text-left">
        {value}
      </dd>
    </div>
  );
}
