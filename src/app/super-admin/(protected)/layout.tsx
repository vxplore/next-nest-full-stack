import SessionGuard from "@/components/super-admin/auth/SessionGuard";
import SuperAdminShell from "@/components/super-admin/dashboard/SuperAdminShell";
import React from "react";

const DashboardLayout = ({
  children,
}: Readonly<{ children: React.ReactNode }>) => {
  return (
    <>
      <SessionGuard />
      <SuperAdminShell>{children}</SuperAdminShell>
    </>
  );
};

export default DashboardLayout;
