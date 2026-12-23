"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandLogo from "../../brand-logo";
import { clinicNavItems } from "./nav-config";

type SidebarProps = {
  clinicName?: string;
  payerLabel?: string;
  adminName?: string;
  adminRole?: string;
};

export default function Sidebar({
  // todo: Replace sample defaults with the authenticated clinic and user identity.
  clinicName = "Wellness Spot Weight Lo...",
  payerLabel = "Payer: Patient · Zira network",
  adminName = "Kelly Turner",
  adminRole = "Clinic admin",
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-[228px] shrink-0 flex-col border-r border-border-soft bg-surface">
      <div className="flex h-14 items-center border-b border-border-soft px-4">
        <Link
          href="/clinic/integrations"
          className="inline-flex items-center gap-2"
        >
          <BrandLogo />
        </Link>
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
    </aside>
  );
}
