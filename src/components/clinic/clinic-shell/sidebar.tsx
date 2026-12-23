"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconX } from "@tabler/icons-react";
import BrandLogo from "../../brand-logo";
import { clinicNavItems } from "./nav-config";

type SidebarProps = {
  clinicName?: string;
  payerLabel?: string;
  adminName?: string;
  adminRole?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
};

export default function Sidebar({
  // todo: Replace sample defaults with the authenticated clinic and user identity.
  clinicName = "Wellness Spot Weight Lo...",
  payerLabel = "Payer: Patient · Zira network",
  adminName = "Kelly Turner",
  adminRole = "Clinic admin",
  mobileOpen = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onClose]);

  const sidebarContent = (isMobile: boolean) => (
    <>
      <div className="flex h-14 items-center justify-between border-b border-border-soft px-4">
        <Link
          href="/clinic/integrations"
          onClick={isMobile ? onClose : undefined}
          className="inline-flex items-center gap-2"
        >
          <BrandLogo />
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="grid size-8 place-items-center rounded-md text-muted hover:bg-panel hover:text-ink"
          >
            <IconX className="size-4" stroke={1.75} />
          </button>
        )}
      </div>

      <div className="border-b border-border-soft p-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-border-soft bg-panel/60 px-2.5 py-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-portal-accent-soft text-xs font-bold text-portal-accent">
            WS
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {clinicName}
            </p>
            <p className="truncate text-[11px] text-muted">{payerLabel}</p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Clinic navigation"
        className="flex-1 overflow-y-auto px-2 py-2.5"
      >
        <ul className="space-y-0.5">
          {clinicNavItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            if (item.disabled) {
              return (
                <li key={item.href}>
                  <span
                    aria-disabled="true"
                    title="This clinic feature is not available yet"
                    className="flex items-center justify-between rounded-md px-3 py-2 text-[13px] font-medium text-muted opacity-60"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="size-4 shrink-0" stroke={1.75} />
                      <span className="truncate">{item.label}</span>
                    </span>
                  </span>
                </li>
              );
            }
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={isMobile ? onClose : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-between rounded-md px-3 py-2 text-[13px] transition-colors ${
                    isActive
                      ? "bg-portal-accent-soft font-semibold text-ink"
                      : "font-medium text-copy hover:bg-panel"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`size-4 shrink-0 ${
                        isActive ? "text-portal-accent" : "text-muted"
                      }`}
                      stroke={1.75}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span
                      className={`ml-2 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                        item.badgeTone === "danger"
                          ? "bg-danger text-white"
                          : "bg-panel text-copy"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex items-center gap-2.5 border-t border-border-soft px-3.5 py-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-panel text-xs font-semibold text-copy">
          KT
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-ink">{adminName}</p>
          <p className="truncate text-[11px] text-muted">{adminRole}</p>
        </div>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[228px] lg:shrink-0 lg:flex-col border-r border-border-soft bg-surface">
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Clinic navigation drawer"
        >
          <div
            className="fixed inset-0 bg-ink/40"
            aria-hidden="true"
            onClick={onClose}
          />
          <aside className="relative z-10 flex h-full w-[260px] max-w-[82vw] flex-col border-r border-border-soft bg-surface shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
