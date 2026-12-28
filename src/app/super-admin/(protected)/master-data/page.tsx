"use client";

import { useState } from "react";
import MasterDataPanel from "@/components/super-admin/master-data/MasterDataPanel";
import type { MasterDataKind } from "@/lib/api/super-admin/master-data";

const masterDataTabs: { id: MasterDataKind; label: string }[] = [
  { id: "qualification", label: "Qualification" },
  { id: "specialty", label: "Speciality" },
];

export default function MasterDataPage() {
  const [activeTab, setActiveTab] = useState<MasterDataKind>("qualification");

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div
          aria-label="Master data types"
          className="flex border-b border-border-soft px-5"
          role="tablist"
        >
          {masterDataTabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                aria-selected={isActive}
                className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                tabIndex={isActive ? 0 : -1}
                type="button"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <MasterDataPanel kind={activeTab} />
      </div>
    </section>
  );
}
