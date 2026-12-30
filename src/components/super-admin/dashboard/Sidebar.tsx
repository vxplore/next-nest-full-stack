"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBuilding,
  IconUser,
  IconTag,
  IconSettings,
  IconLogout2,
  IconUserShield,
  IconHome,
  IconMapPinned,
  IconBriefcasePin,
  IconX,
  IconUserSpark,
  IconHexagonAsterisk,
  IconStethoscope,
  IconUsersGroup
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/super-admin/client";
import Image from "next/image";

const menuItems = [
  { name: "Home", path: "/super-admin/home", icon: IconHome },
  {
    name: "Central Account",
    path: "/super-admin/central-account",
    icon: IconBriefcasePin,
  },
  {
    name: "Organization",
    path: "/super-admin/organization",
    icon: IconBuilding,
  },
  {
    name: "Organization User",
    path: "/super-admin/organization-user",
    icon: IconUser,
  },
  {
    name: "Organization User Access",
    path: "/super-admin/organization-user-access",
    icon: IconUserShield ,
  },
  {
    name: "Master Data",
    path: "/super-admin/master-data",
    icon: IconHexagonAsterisk,
  },
  {
    name: "Clinics",
    path: "/super-admin/clinic",
    icon: IconMapPinned,
  },
  {
    name: "Providers",
    path: "/super-admin/providers",
    icon: IconStethoscope,
  },
  {
    name: "Provider Groups",
    path: "/super-admin/provider-groups",
    icon: IconUsersGroup,
  },
  {
    name: "Catalogue & pricing",
    path: "/super-admin/catalogue",
    icon: IconTag,
  },
  {
    name: "Manage Admin",
    path: "/super-admin/create-admin",
    icon: IconUserSpark,
  },
  { name: "Settings", path: "/super-admin/settings", icon: IconSettings },
];

type SidebarProps = {
  mobileOpen?: boolean;
  onClose?: () => void;
};

export default function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onClose]);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await api.post("/admin/auth/logout");
    } finally {
      onClose?.();
      router.replace("/super-admin/login");
      router.refresh();
    }
  }

  const sidebarContent = (isMobile: boolean) => (
    <>
      {/* Logo */}
      <div className="flex h-16.25 items-center justify-between border-b border-border px-4">
        <Image src={"/logo.webp"} height={30} width={120} alt="logo" />
        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="grid size-8 place-items-center rounded-md text-muted hover:bg-primary-soft hover:text-primary"
          >
            <IconX size={18} stroke={1.8} />
          </button>
        )}
      </div>

      {/* Admin Profile */}
      <div className="m-3 rounded-lg border border-border bg-background p-3">
        <p className="font-semibold text-sm text-primary">InspirelyMD</p>
        <p className="text-xs text-muted">Super admin</p>
      </div>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          const active =
            pathname === item.path || pathname.startsWith(`${item.path}/`);

          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={isMobile ? onClose : undefined}
              className={`mb-1 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${
                active
                  ? "bg-primary-soft font-semibold text-primary"
                  : "text-primary hover:bg-primary-soft"
              }`}
            >
              <Icon size={18} stroke={1.8} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile */}
      <div className="border-t border-border p-4">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-md text-left disabled:cursor-not-allowed disabled:opacity-60"
        >
          <p className="text-xs text-muted">
            <IconLogout2 />
          </p>
          <p className="text-xs text-muted">
            {isLoggingOut ? "Logging out..." : "Logout"}
          </p>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden h-full min-h-0 w-58 shrink-0 flex-col border-r border-border bg-surface md:flex">
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Super admin navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={onClose}
          />
          <aside className="relative z-10 flex h-full w-64 max-w-[82vw] flex-col border-r border-border bg-surface shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
