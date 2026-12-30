"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { portalTheme } from "../../../styles/portal-theme";
import { clinicNavItems } from "./nav-config";
import Sidebar from "./sidebar";
import TopBar from "./top-bar";

type ClinicShellProps = {
  children: ReactNode;
  pageTitle?: string;
  breadcrumbParent?: string;
  onSearchChange?: (value: string) => void;
};

export default function ClinicShell({
  children,
  pageTitle,
  breadcrumbParent = "Wellness Spot",
  onSearchChange,
}: ClinicShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const matchedNav = [...clinicNavItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
  const resolvedTitle = pageTitle ?? matchedNav?.label ?? "Clinic";

  return (
    <div
      className={`flex min-h-screen bg-panel/40 text-ink ${portalTheme.clinic}`}
      data-portal="clinic"
    >
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          breadcrumbParent={breadcrumbParent}
          title={resolvedTitle}
          onSearchChange={onSearchChange}
          onMenuOpen={() => setMobileMenuOpen(true)}
        />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
