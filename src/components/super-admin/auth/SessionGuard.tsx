"use client";

import { api, renewAdminSession } from "@/lib/api/super-admin/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const SESSION_RENEWAL_INTERVAL_MS = 12 * 60 * 1000;

type PlatformAdminIdentity = {
  type: "ADMIN" | "SUPER_ADMIN";
};

export default function SessionGuard() {
  const router = useRouter();

  useEffect(() => {
    let isCurrent = true;
    let renewalTimer: ReturnType<typeof setTimeout>;

    async function checkSession() {
      try {
        const response = await api.get<PlatformAdminIdentity>("/admin/auth/me");
        if (response.data?.type !== "SUPER_ADMIN") {
          await api.post("/admin/auth/logout");
          throw new Error("Super admin access required");
        }
        if (isCurrent) scheduleRenewal();
      } catch {
        if (isCurrent) {
          router.replace("/super-admin/login");
        }
      }
    }

    function scheduleRenewal() {
      renewalTimer = setTimeout(async () => {
        try {
          if (!(await renewAdminSession())) {
            if (isCurrent) router.replace("/super-admin/login");
            return;
          }
          if (isCurrent) scheduleRenewal();
        } catch {
          if (isCurrent) router.replace("/super-admin/login");
        }
      }, SESSION_RENEWAL_INTERVAL_MS);
    }

    void checkSession();

    return () => {
      isCurrent = false;
      clearTimeout(renewalTimer);
    };
  }, [router]);

  return null;
}
