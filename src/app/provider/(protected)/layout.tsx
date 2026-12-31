import { Suspense, type ReactNode } from "react";
import ProviderShell from "../../../components/provider/provider-shell/provider-shell";

export default function ProviderLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-panel/40" />}>
      <ProviderShell>{children}</ProviderShell>
    </Suspense>
  );
}
