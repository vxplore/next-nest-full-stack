"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { IconEye, IconEyeOff, IconLock } from "@tabler/icons-react";
import BrandLogo from "../../../../components/brand-logo";
import { ApiError } from "../../../../lib/api/client";
import { loginClinic } from "../../../../lib/api/clinic/auth";
import { portalTheme } from "../../../../styles/portal-theme";

export default function ClinicLoginPage() {
  return (
    <Suspense fallback={<p>Loading login page...</p>}>
      <LoginPage />
    </Suspense>
  );
}

function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/clinic/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Enter both your work email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await loginClinic({
        email,
        password,
      });

      const destination =
        session.redirectTo && session.redirectTo.startsWith("/clinic/")
          ? session.redirectTo
          : nextPath.startsWith("/clinic/")
            ? nextPath
            : "/clinic/dashboard";

      router.replace(destination);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 403) {
        setError(
          err.message ||
            "Your clinic account is awaiting admin approval. Sign-in is unavailable until it is active.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to sign in. Please try again.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className={`flex min-h-screen flex-col bg-panel/40 text-ink ${portalTheme.clinic}`}
      data-portal="clinic"
    >
      <header className="flex h-16 items-center justify-between border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-[6vw]">
        <Link
          href="/"
          aria-label="InspirelyMD home"
          className="inline-flex items-center gap-2.5"
        >
          <BrandLogo />
        </Link>

        <div className="flex items-center gap-3 text-xs">
          <span className="hidden font-medium text-muted sm:inline">
            New clinic?
          </span>
          <Link
            href="/clinic/onboarding"
            className="rounded-md border border-border-soft bg-surface px-3 py-1.5 font-semibold text-copy transition-colors hover:bg-panel"
          >
            Start onboarding
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:py-12">
        <section className="w-full max-w-[440px] rounded-xl border border-border-soft bg-surface shadow-card">
          <div className="border-b border-border-soft px-7 py-6 max-sm:px-5">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-[1.1px] text-primary">
              <IconLock className="size-3.5" stroke={2} />
              Clinic portal
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              Sign in to your clinic
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Access patients, orders, labs, and billing for your organization.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 px-7 py-6 max-sm:px-5"
          >
            <div className="grid gap-1.5">
              <label
                htmlFor="clinic-email"
                className="text-xs font-semibold text-copy"
              >
                Work email <span className="text-danger">*</span>
              </label>
              <input
                id="clinic-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@clinic.com"
                className="h-11 w-full rounded-md border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-subtle transition-colors focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
              />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="clinic-password"
                  className="text-xs font-semibold text-copy"
                >
                  Password <span className="text-danger">*</span>
                </label>
                <Link
                  href="/clinic/forgot-password"
                  className="text-[11px] font-medium text-muted hover:text-ink hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="clinic-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-md border border-border bg-surface pl-3.5 pr-10 text-sm text-ink placeholder:text-subtle transition-colors focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded text-muted hover:bg-panel hover:text-ink"
                >
                  {showPassword ? (
                    <IconEyeOff className="size-4" stroke={1.75} />
                  ) : (
                    <IconEye className="size-4" stroke={1.75} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-xs font-medium text-danger"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="border-t border-border-soft bg-panel/30 px-7 py-4 text-center text-xs text-muted max-sm:px-5">
            Need a clinic account?{" "}
            <Link
              href="/clinic/onboarding"
              className="font-semibold text-ink underline underline-offset-4 hover:text-primary"
            >
              Apply for onboarding
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
