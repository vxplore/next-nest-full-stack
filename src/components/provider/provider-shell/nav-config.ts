import type { ComponentType } from "react";
import {
  IconCertificate,
  IconClipboardCheck,
  IconFileText,
  IconLayoutDashboard,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";

export type ProviderNavIconProps = {
  className?: string;
  stroke?: number;
};

export type ProviderNavItem = {
  label: string;
  href: string;
  icon: ComponentType<ProviderNavIconProps>;
  badge?: number;
  disabled?: boolean;
};

export const providerNavItems: ProviderNavItem[] = [
  { label: "Overview", href: "/provider/demo", icon: IconLayoutDashboard },
  {
    label: "Clinical Reviews",
    href: "/provider/reviews",
    icon: IconClipboardCheck,
    disabled: true,
  },
  {
    label: "Patients",
    href: "/provider/patients",
    icon: IconUsers,
    disabled: true,
  },
  {
    label: "Prescriptions",
    href: "/provider/prescriptions",
    icon: IconFileText,
    disabled: true,
  },
  {
    label: "Credentials",
    href: "/provider/credentials",
    icon: IconCertificate,
    disabled: true,
  },
  {
    label: "Settings",
    href: "/provider/settings",
    icon: IconSettings,
    disabled: true,
  },
];
