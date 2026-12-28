import type { ComponentType } from "react";
import {
  IconBell,
  IconBook,
  IconBuildingHospital,
  IconCalendarEvent,
  IconClipboardList,
  IconCreditCard,
  IconFileText,
  IconFlask,
  IconLayoutDashboard,
  IconMessage,
  IconPackage,
  IconPill,
  IconPlugConnected,
  IconRefresh,
  IconReportAnalytics,
  IconSettings,
  IconSpeakerphone,
  IconUsers,
} from "@tabler/icons-react";

export type NavIconProps = {
  className?: string;
  stroke?: number;
};

export type NavItem = {
  label: string;
  href: string;
  icon: ComponentType<NavIconProps>;
  badge?: number;
  badgeTone?: "default" | "danger";
  disabled?: boolean;
};

export const clinicNavItems: NavItem[] = [
  { label: "Dashboard", href: "/clinic/dashboard", icon: IconLayoutDashboard },
  { label: "Patients", href: "/clinic/patients", icon: IconUsers },
  {
    label: "Messages",
    href: "/clinic/messages",
    icon: IconMessage,
    badge: 3,
    disabled: true,
  },
  {
    label: "Formulary",
    href: "/clinic/formulary",
    icon: IconPill,
    disabled: true,
  },
  {
    label: "Visits",
    href: "/clinic/visits",
    icon: IconCalendarEvent,
    badge: 6,
    disabled: true,
  },
  {
    label: "Products",
    href: "/clinic/products",
    icon: IconPackage,
    disabled: false,
  },
  {
    label: "Labs",
    href: "/clinic/labs",
    icon: IconFlask,
    badge: 2,
    disabled: true,
  },
  {
    label: "Forms",
    href: "/clinic/forms",
    icon: IconClipboardList,
    disabled: false,
  },
  {
    label: "Prescriptions",
    href: "/clinic/prescriptions",
    icon: IconFileText,
    disabled: true,
  },
  {
    label: "Integrations",
    href: "/clinic/integrations",
    icon: IconPlugConnected,
    disabled: true,
  },
  {
    label: "Orders",
    href: "/clinic/orders",
    icon: IconBuildingHospital,
    badge: 4,
    badgeTone: "danger",
    disabled: true,
  },
  {
    label: "Subscriptions",
    href: "/clinic/subscriptions",
    icon: IconRefresh,
    disabled: true,
  },
  {
    label: "Billing",
    href: "/clinic/billing",
    icon: IconCreditCard,
    disabled: true,
  },
  {
    label: "Reports",
    href: "/clinic/reports",
    icon: IconReportAnalytics,
    disabled: true,
  },
  {
    label: "Marketing",
    href: "/clinic/marketing",
    icon: IconSpeakerphone,
    disabled: true,
  },
  {
    label: "Knowledge base",
    href: "/clinic/knowledge-base",
    icon: IconBook,
    disabled: true,
  },
  {
    label: "Settings",
    href: "/clinic/settings",
    icon: IconSettings,
    disabled: true,
  },
];
