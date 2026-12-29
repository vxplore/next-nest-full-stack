"use client";

import type { ProductTab, ProductTabCounts } from "./types";

type ProductsTabsProps = {
  activeTab: ProductTab;
  counts: ProductTabCounts;
  onChange: (tab: ProductTab) => void;
};

export default function ProductsTabs({
  activeTab,
  counts,
  onChange,
}: ProductsTabsProps) {
  const tabs: Array<{ id: ProductTab; label: string; count?: number; active: boolean }> = [
    { id: "products", label: "Products", count: counts.products, active: true },
    { id: "storefront_studio", label: "Storefront Studio", active: false },
    { id: "promo_codes", label: "Promo codes", count: counts.promoCodes, active: false },
    { id: "smart_upload", label: "Smart upload", active: false },
  ];

  return (
    <div className="flex items-center gap-6 border-b border-slate-200">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            disabled={!tab.active}
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative flex items-center gap-2 pb-3 text-sm font-medium transition-colors  ${
              isActive
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">
                {tab.count}
              </span>
            )}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-900" />
            )}
          </button>
        );
      })}
    </div>
  );
}
