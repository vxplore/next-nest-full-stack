"use client";

import { useState } from "react";
import type { ProductCategory, ProductDetail, ProductStatus } from "./types";

type ProductOverviewFormProps = {
  value: ProductDetail;
  categories: ProductCategory[];
  onChange: (next: ProductDetail) => void;
};

const STATUS_OPTIONS: Array<{
  value: ProductStatus;
  title: string;
  description: string;
}> = [
  {
    value: "LIVE",
    title: "Live",
    description: "On storefront and available to invite",
  },
  {
    value: "INVITE_ONLY",
    title: "Invite only",
    description: "Hidden from storefront; staff can enrol",
  },
  {
    value: "DRAFT",
    title: "Draft",
    description: "Not available to patients",
  },
];

export default function ProductOverviewForm({
  value,
  categories,
  onChange,
}: ProductOverviewFormProps) {
  const [addingTag, setAddingTag] = useState(false);
  const [draftTag, setDraftTag] = useState("");

  function commitTag() {
    const trimmed = draftTag.trim();
    if (trimmed && !value.tags.includes(trimmed)) {
      onChange({ ...value, tags: [...value.tags, trimmed] });
    }
    setDraftTag("");
    setAddingTag(false);
  }

  function removeTag(tag: string) {
    onChange({ ...value, tags: value.tags.filter((t) => t !== tag) });
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-[14px] font-semibold text-slate-900">Basics</h2>

      <div className="mt-4 space-y-5">
        <div>
          <label
            htmlFor="product-name"
            className="block text-[12px] font-medium text-slate-700"
          >
            Product name <span className="text-rose-500">*</span>
          </label>
          <input
            id="product-name"
            type="text"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            placeholder="e.g. Tirzepatide Weight Loss Program"
            className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="therapy-category"
              className="block text-[12px] font-medium text-slate-700"
            >
              Therapy category <span className="text-rose-500">*</span>
            </label>
            <select
              id="therapy-category"
              value={value.categoryUid}
              onChange={(e) =>
                onChange({
                  ...value,
                  categoryUid: e.target.value,
                  categoryLabel:
                    categories.find(
                      (category) => category.uid === e.target.value,
                    )?.name ?? "",
                })
              }
              className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              <option value="" disabled>
                {categories.length
                  ? "Select a category"
                  : "No active categories"}
              </option>
              {categories.map((category) => (
                <option key={category.uid} value={category.uid}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="internal-sku"
              className="block text-[12px] font-medium text-slate-700"
            >
              Internal SKU
            </label>
            <input
              id="internal-sku"
              type="text"
              value={value.sku}
              onChange={(e) => onChange({ ...value, sku: e.target.value })}
              placeholder="e.g. WS-TIRZ"
              className="mt-1.5 h-9 w-full rounded-md border border-slate-300 px-3 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="short-description"
            className="block text-[12px] font-medium text-slate-700"
          >
            Short description
          </label>
          <textarea
            id="short-description"
            rows={3}
            maxLength={140}
            value={value.shortDescription}
            onChange={(e) =>
              onChange({ ...value, shortDescription: e.target.value })
            }
            placeholder="Describe the program, check-ins, and dosing cadence."
            className="mt-1.5 w-full rounded-md border border-slate-300 p-3 text-[13px] text-slate-900 focus:border-slate-500 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Shown on the storefront card and checkout. 140 characters max.
          </p>
        </div>

        <div>
          <div className="text-[12px] font-medium text-slate-700">Tags</div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {value.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => removeTag(tag)}
                title="Remove tag"
                className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-[12px] font-medium text-slate-800 hover:bg-slate-50"
              >
                <span className="text-emerald-600">✓</span>
                <span>{tag}</span>
              </button>
            ))}

            {addingTag ? (
              <input
                type="text"
                autoFocus
                value={draftTag}
                onChange={(e) => setDraftTag(e.target.value)}
                onBlur={commitTag}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitTag();
                  } else if (e.key === "Escape") {
                    setDraftTag("");
                    setAddingTag(false);
                  }
                }}
                placeholder="Tag name"
                className="h-7 w-28 rounded-full border border-slate-400 px-3 text-[12px] text-slate-900 focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setAddingTag(true)}
                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
              >
                + Add tag
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <div className="text-[13px] font-semibold text-slate-900">Status</div>
          <div className="mt-3 text-[12px] font-medium text-slate-700">
            Product status
          </div>

          <div className="mt-2 flex flex-wrap gap-3 w-full">
            {STATUS_OPTIONS.map((opt) => {
              const selected = value.status === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3.5 transition-colors ${
                    selected
                      ? "border-slate-900 bg-slate-50/70"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="productStatus"
                    checked={selected}
                    onChange={() => onChange({ ...value, status: opt.value })}
                    className="mt-0.5 accent-slate-900"
                  />
                  <div>
                    <div className="text-[13px] font-semibold text-slate-900">
                      {opt.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {opt.description}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
