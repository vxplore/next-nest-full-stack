import type { ReactNode } from "react";
import ClinicShell from "../../../components/clinic/clinic-shell/clinic-shell";

export default function ClinicLayout({ children }: { children: ReactNode }) {

  return <ClinicShell>{children}</ClinicShell>;
}
// git check