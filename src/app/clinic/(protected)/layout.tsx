import { Suspense, type ReactNode } from "react";
import ClinicShell from "../../../components/clinic/clinic-shell/clinic-shell";

export default function ClinicLayout({ children }: { children: ReactNode }) {
  // todo: Verify the protected clinic session before rendering the shell.
  return (
    <Suspense fallback={<div className="min-h-screen bg-panel/40" />}>
      <ClinicShell>{children}</ClinicShell>
    </Suspense>
  );
}
// git check
