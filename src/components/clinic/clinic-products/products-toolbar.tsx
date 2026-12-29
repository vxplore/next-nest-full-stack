"use client";

import type { ProductFacets, ProductSummaryCounts } from "./types";

type ProductsToolbarProps = {
  search: string;
  category: string;
  storefront: string;
  readiness: string;
  facets: ProductFacets;
  summary: ProductSummaryCounts;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onStorefrontChange: (value: string) => void;
  onReadinessChange: (value: string) => void;
  onSmartUploadClick: () => void;
  onNewProductClick: () => void;
};

export default function ProductsToolbar({
  search,
  category,
  storefront,
  readiness,
  facets,
  summary,
  onSearchChange,
  onCategoryChange,
  onStorefrontChange,
  onReadinessChange,
  onSmartUploadClick,
  onNewProductClick,
}: ProductsToolbarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Programs you sell
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            A product is a program: medications, plans, intake and check-in
            forms, and a storefront listing. Patients pay the product price,
            never the pharmacy cost.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onSmartUploadClick}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Smart upload
          </button>
          <button
            type="button"
            onClick={onNewProductClick}
            className="rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + New product
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products"
            className="w-64 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />

          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Category filter"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-slate-500 focus:outline-none"
          >
            <option value="All">Category All</option>
            {facets.categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={storefront}
            onChange={(e) => onStorefrontChange(e.target.value)}
            aria-label="Storefront filter"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-slate-500 focus:outline-none"
          >
            <option value="Any">Storefront Any</option>
            {facets.storefronts
              .filter((s) => s !== "Any")
              .map((status) => (
                <option key={status} value={status}>
                  {status === "PENDING_APPROVAL"
                    ? "Pending approval"
                    : status.charAt(0) + status.slice(1).toLowerCase()}
                </option>
              ))}
          </select>

          <select
            value={readiness}
            onChange={(e) => onReadinessChange(e.target.value)}
            aria-label="Readiness filter"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-slate-500 focus:outline-none"
          >
            <option value="Any">Readiness Any</option>
            {facets.readiness.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500">
          {summary.liveOnStorefront} live on storefront · {summary.notLive} not
          live
        </p>
      </div>
    </div>
  );
}
