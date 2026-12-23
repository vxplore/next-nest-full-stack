"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconAlertTriangle,
  IconBuilding,
  IconUsers,
  IconUser,
  IconPackage,
  IconFlask,
  IconTag,
  IconTruck,
  IconFileText,
  IconShield,
  IconCreditCard,
  IconChartBar,
  IconSettings,
  IconLogout2,
  IconUserShield,
  IconHome,
  IconMapPinned,
  IconBriefcasePin,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
    name: "Clinics",
    path: "/super-admin/clinic",
    icon: IconMapPinned,
  },
  {
    name: "Catalogue & pricing",
    path: "/super-admin/catalogue",
    icon: IconTag,
  },
  {
    name: "Manage Admin",
    path: "/super-admin/create-admin",
    icon: IconUserShield,
  },
  { name: "Settings", path: "/super-admin/settings", icon: IconSettings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await api.post("/admin/auth/logout");
    } finally {
      router.replace("/super-admin/login");
      router.refresh();
    }
  }

  return (
    <aside className="hidden h-full min-h-0 w-58 shrink-0 flex-col border-r border-border bg-surface md:flex">
      {/* Logo */}
      <div className="flex h-16.25 items-center border-b border-border px-4">
        <Image src={"/logo.webp"} height={30} width={120} alt="logo" />
      </div>

      {/* Admin Profile */}
      <div className="m-3 rounded-lg border border-border bg-background p-3">
        <p className="font-semibold text-sm text-primary">InspirelyMD</p>
        <p className="text-xs text-muted">Super admin</p>
      </div>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2">
        {menuItems.map((item, index) => {
          const Icon = item.icon;

          const active =
            pathname === item.path || pathname.startsWith(`${item.path}/`);

          return (
            <Link
              key={item.path}
              href={item.path}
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
      <div className="border border-border p-4">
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
    </aside>
  );
}
