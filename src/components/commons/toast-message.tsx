// src/lib/toast.ts
import Swal, { type SweetAlertIcon } from "sweetalert2";

export type ToastType = "info" | "success" | "error" | "warning";

export type ToastOptions = {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose?: () => void;
};

const toastMixin = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
});

const iconByType: Record<ToastType, SweetAlertIcon> = {
  info: "info",
  success: "success",
  error: "error",
  warning: "warning",
};

export function showToast({
  message,
  type = "info",
  duration = 3000,
  onClose,
}: ToastOptions) {
  if (typeof window === "undefined") return;

  return toastMixin.fire({
    icon: iconByType[type],
    title: message,
    timer: duration,
    didClose: () => {
      onClose?.();
    },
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