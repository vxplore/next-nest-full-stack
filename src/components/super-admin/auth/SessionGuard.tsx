"use client";

import { api } from "@/lib/api/super-admin/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type PlatformAdminIdentity = {
  type: "ADMIN" | "SUPER_ADMIN";
};

export default function SessionGuard() {
  const router = useRouter();

  useEffect(() => {
    let isCurrent = true;

    async function checkSession() {
      try {
        const response = await api.get<PlatformAdminIdentity>("/admin/auth/me");
        if (response.data?.type !== "SUPER_ADMIN") {
          await api.post("/admin/auth/logout");
          throw new Error("Super admin access required");
        }
      } catch {
        if (isCurrent) {
          router.replace("/super-admin/login");
        }
      }
    }

    void checkSession();

    return () => {
      isCurrent = false;
    };
  }, [router]);

  return null;
}
