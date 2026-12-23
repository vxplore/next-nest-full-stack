"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

const pageNames: Record<string, string> = {
  "/super-admin/home": "Home",
  "/super-admin/central-account": "Central Account",
  "/super-admin/organization": "Organization",
  "/super-admin/organization-user": "Organization User",
  "/super-admin/center": "Center",
  "/super-admin/orders": "Orders",
  "/super-admin/labs": "Labs",
  "/super-admin/catalogue": "Catalogue & pricing",
  "/super-admin/pharmacies": "Pharmacies & routing",
  "/super-admin/billing": "Billing",
  "/super-admin/reports": "Reports",
  "/super-admin/settings": "Settings",
  "/super-admin/create-admin": "Admin Management",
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

  const currentPage = pageNames[pathname] || "Dashboard";

  return (
    <header className="flex min-h-16.25 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 md:px-6">
      <div className="mt-3">
        <p className="text-xs text-text-secondary">Platform admin</p>
        <div className="flex gap-2 mt-1 items-center">
          <h3 className="font-semibold text-primary text-xl">{currentPage}</h3>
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
        </div>
      </div>
    </header>
  );
}
