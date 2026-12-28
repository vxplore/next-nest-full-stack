"use client";

import { useState } from "react";
import CategoriesPanel from "@/components/super-admin/catalogue/CategoriesPanel";
import ProgramsPanel from "@/components/super-admin/catalogue/ProgramsPanel";

type CatalogueTab = "categories" | "programs";

const catalogueTabs: { id: CatalogueTab; label: string }[] = [
  { id: "categories", label: "Program Categories" },
  { id: "programs", label: "Programs" },
];

export default function CataloguePage() {
  const [activeTab, setActiveTab] = useState<CatalogueTab>("categories");

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div
          aria-label="Catalogue sections"
          className="flex border-b border-border-soft px-5"
          role="tablist"
        >
          {catalogueTabs.map((tab) => {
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

        {activeTab === "categories" ? <CategoriesPanel /> : <ProgramsPanel />}
      </div>
    </section>
  );
}
