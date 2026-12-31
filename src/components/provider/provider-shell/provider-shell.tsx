"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { portalTheme } from "../../../styles/portal-theme";
import { providerNavItems } from "./nav-config";
import ProviderSidebar from "./sidebar";
import ProviderTopBar from "./top-bar";

type ProviderShellProps = {
  children: ReactNode;
  pageTitle?: string;
  breadcrumbParent?: string;
  onSearchChange?: (value: string) => void;
};

export default function ProviderShell({
  children,
  pageTitle,
  breadcrumbParent = "Provider Portal",
  onSearchChange,
}: ProviderShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const matchedNav = [...providerNavItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
  const resolvedTitle = pageTitle ?? matchedNav?.label ?? "Provider";

  return (
    <div
      className={`flex min-h-screen bg-panel/40 text-ink ${portalTheme.provider}`}
      data-portal="provider"
    >
      <ProviderSidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <ProviderTopBar
          breadcrumbParent={breadcrumbParent}
          title={resolvedTitle}
          onSearchChange={onSearchChange}
          onMenuOpen={() => setMobileMenuOpen(true)}
        />
        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
