"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { IconMenu2, IconPlus } from "@tabler/icons-react";
import { Button, Group } from "@mantine/core";
import { OPEN_ADD_PROVIDER_EVENT } from "../providers/constants";

const pageNames: Record<string, string> = {
  "/super-admin/home": "Home",
  "/super-admin/central-account": "Central Account",
  "/super-admin/organization": "Organization",
  "/super-admin/organization-user": "Organization User",
  "/super-admin/clinic": "Clinics",
  "/super-admin/catalogue": "Catalogue & pricing",
  "/super-admin/orders": "Orders",
  "/super-admin/labs": "Labs",
  "/super-admin/pharmacies": "Pharmacies & routing",
  "/super-admin/billing": "Billing",
  "/super-admin/reports": "Reports",
  "/super-admin/settings": "Settings",
  "/super-admin/create-admin": "Admin Management",
  "/super-admin/clinic/add-clinic": "Add Clinic",
  "/super-admin/organization-user-access": "Organization User Access",
  "/super-admin/master-data": "Master Data",
  "/super-admin/providers": "Providers",
  "/super-admin/provider-groups": "Provider Groups",
};

function getPageTitle(pathname: string): string {
  if (pageNames[pathname]) return pageNames[pathname];
  const match = Object.keys(pageNames)
    .sort((a, b) => b.length - a.length)
    .find((key) => pathname === key || pathname.startsWith(`${key}/`));
  return match ? pageNames[match] : "Dashboard";
}

function CurrentDate() {
  return (
    <p className="text-xs text-text-secondary">
      {new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
      })}
    </p>
  );
}

export default function Header({ onMenuOpen }: { onMenuOpen?: () => void }) {
  const pathname = usePathname();
  const isClinicDirectory = pathname === "/super-admin/clinic";
  const isProvidersDirectory = pathname === "/super-admin/providers";
  const isProviderGroupsDirectory = pathname === "/super-admin/provider-groups";
  const isProviderGroupDetail = pathname.startsWith(
    "/super-admin/provider-groups/",
  );
  const isClinicSetup = pathname === "/super-admin/clinic/add-clinic";
  const currentPage = getPageTitle(pathname);

  const [groupsOpened, setGroupsOpened] = useState(false);
  const [groupHeader, setGroupHeader] = useState<{
    name: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{
        name: string;
        status: string;
      } | null>;
      setGroupHeader(custom.detail);
    };
    window.addEventListener("provider-group-header-update", handler);
    return () =>
      window.removeEventListener("provider-group-header-update", handler);
  }, []);

  if (isClinicSetup) {
    return onMenuOpen ? (
      <header className="flex items-center border-b border-border bg-surface px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          className="grid size-9 place-items-center rounded-md border border-border bg-surface text-primary hover:bg-primary-soft"
        >
          <IconMenu2 size={20} stroke={1.8} />
        </button>
      </header>
    ) : null;
  }
  return (
    <header className="flex min-h-16.25 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-5 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuOpen && (
          <button
            type="button"
            onClick={onMenuOpen}
            aria-label="Open navigation menu"
            className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-surface text-primary hover:bg-primary-soft md:hidden"
          >
            <IconMenu2 size={20} stroke={1.8} />
          </button>
        )}
        <div className="min-w-0">
          <p className="truncate text-xs text-text-secondary">
            Platform admin
            {isClinicDirectory && " › Network"}
            {isProviderGroupDetail && " › Provider groups"}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-semibold text-primary text-lg sm:text-xl">
              {isProviderGroupDetail && groupHeader
                ? groupHeader.name
                : currentPage}
            </h3>
            {isProviderGroupDetail && groupHeader ? (
              <>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    groupHeader.status === "ACTIVE"
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {groupHeader.status === "ACTIVE"
                    ? "Network + AI"
                    : "Inactive"}
                </span>
                <span className="text-xs text-text-secondary">
                  Medical director: Dr. Elena Marsh, MD
                </span>
              </>
            ) : isClinicDirectory ? (
              <p className="text-xs text-text-secondary">
                Clinics are InspirelyMD customers
              </p>
            ) : (
              <Suspense
                fallback={
                  <span
                    className="inline-block h-4 w-36 animate-pulse rounded bg-border"
                    aria-hidden="true"
                  />
                }
              >
                <CurrentDate />
              </Suspense>
            )}
          </div>
        </div>
      </div>
      {isClinicDirectory && (
        <Link
          href="/super-admin/clinic/add-clinic"
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          <IconPlus size={16} aria-hidden="true" />
          Add clinic
        </Link>
      )}
      {isProvidersDirectory && (
        <Group justify="space-between" align="center" gap="md" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Button variant="default" onClick={() => setGroupsOpened(true)}>
              Provider groups
            </Button>
            <Button variant="default" onClick={() => setGroupsOpened(true)}>
              Export
            </Button>
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={() =>
                window.dispatchEvent(new Event(OPEN_ADD_PROVIDER_EVENT))
              }
              className="btn-primary"
            >
              Add provider
            </Button>
          </Group>
        </Group>
      )}
      {isProviderGroupsDirectory && (
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new Event("open-add-provider-group"))
          }
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-[12px] font-medium text-white hover:bg-slate-800"
        >
          <IconPlus size={16} aria-hidden="true" />
          Add group
        </button>
      )}
      {isProviderGroupDetail && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
          >
            Edit routing
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-[12px] font-medium text-white hover:bg-slate-800"
          >
            <IconPlus size={16} aria-hidden="true" />
            Add provider
          </button>
        </div>
      )}
    </header>
  );
}
