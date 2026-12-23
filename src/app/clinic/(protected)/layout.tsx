import type { ReactNode } from "react";
import ClinicShell from "../../../components/clinic/clinic-shell/clinic-shell";

export default function ClinicLayout({ children }: { children: ReactNode }) {
  // todo: Verify the protected clinic session before rendering the shell.
  return <ClinicShell>{children}</ClinicShell>;
}
// git check
