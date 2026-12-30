"use client";

import { notifications } from "@mantine/notifications";
import {
  IconAlertTriangle,
  IconCheck,
  IconInfoCircle,
  IconX,
} from "@tabler/icons-react";
import type { ReactNode } from "react";

export type ToastType = "info" | "success" | "error" | "warning";

export type ToastOptions = {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose?: () => void;
};

const colorByType: Record<ToastType, string> = {
  info: "blue",
  success: "teal",
  error: "red",
  warning: "yellow",
};

const iconByType: Record<ToastType, ReactNode> = {
  info: <IconInfoCircle size={18} />,
  success: <IconCheck size={18} />,
  error: <IconX size={18} />,
  warning: <IconAlertTriangle size={18} />,
};

export function showToast({
  message,
  type = "info",
  duration = 3000,
  onClose,
}: ToastOptions) {
  if (typeof window === "undefined") return;

  return notifications.show({
    message,
    color: colorByType[type],
    icon: iconByType[type],
    autoClose: duration,
    withCloseButton: true,
    onClose,
  });
}

export const toast = {
  info: (message: string, duration?: number, onClose?: () => void) =>
    showToast({ message, type: "info", duration, onClose }),
  success: (message: string, duration?: number, onClose?: () => void) =>
    showToast({ message, type: "success", duration, onClose }),
  error: (message: string, duration?: number, onClose?: () => void) =>
    showToast({ message, type: "error", duration, onClose }),
  warning: (message: string, duration?: number, onClose?: () => void) =>
    showToast({ message, type: "warning", duration, onClose }),
};
