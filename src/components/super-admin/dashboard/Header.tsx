"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { IconPlus } from "@tabler/icons-react";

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
};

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

export default function Header() {
  const pathname = usePathname();
  const isClinicDirectory = pathname === "/super-admin/clinic";
  const currentPage = pageNames[pathname] || "Dashboard";

  return (
    <header className="flex min-h-16.25 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-3 md:px-6">
      <div className="min-w-0">
        <p className="text-xs text-text-secondary">
          Platform admin{isClinicDirectory && " › Network"}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-primary text-xl">{currentPage}</h3>
          {isClinicDirectory ? (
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
      {isClinicDirectory && (
        <Link
          href="/super-admin/clinic/add-clinic"
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          <IconPlus size={16} aria-hidden="true" />
          Add clinic
        </Link>
      )}
    </header>
  );
}
