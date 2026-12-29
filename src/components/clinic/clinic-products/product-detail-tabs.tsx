"use client";

import type { ProductDetailTab } from "./types";

type ProductDetailTabsProps = {
  activeTab: ProductDetailTab;
  onChange: (tab: ProductDetailTab) => void;
};

const DETAIL_TABS: Array<{ id: ProductDetailTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "plans_pricing", label: "Plans & pricing" },
  { id: "medications_dosing", label: "Medications & dosing" },
  { id: "forms_consents", label: "Forms & consents" },
  { id: "storefront_listing", label: "Storefront listing" },
  { id: "availability", label: "Availability" },
  { id: "activity", label: "Activity" },
];

export default function ProductDetailTabs({
  activeTab,
  onChange,
}: ProductDetailTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-6 border-b border-slate-200">
      {DETAIL_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative pb-3 text-[12px] font-medium transition-colors ${
              isActive
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-900" />
            )}
          </button>
        );
      })}
    </div>
  );
}
