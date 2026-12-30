"use client";

import Link from "next/link";
import { useState } from "react";
import Swal from "sweetalert2";
import ProductFormBindingDrawer from "./product-form-binding-drawer";
import type {
  ProductFormBinding,
  ProductFormOption,
  ProductFormsConsentsState,
} from "./types";

type ProductFormsConsentsTabProps = {
  value: ProductFormsConsentsState;
  availableForms: ProductFormOption[];
  onChange: (next: ProductFormsConsentsState) => void;
};

function statusBadgeClass(status: string) {
  if (status === "Published") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (status === "Required") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export default function ProductFormsConsentsTab({
  value,
  availableForms,
  onChange,
}: ProductFormsConsentsTabProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBinding, setEditingBinding] =
    useState<ProductFormBinding | null>(null);

  const handleOpenAdd = () => {
    setEditingBinding(null);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (binding: ProductFormBinding) => {
    setEditingBinding(binding);
    setDrawerOpen(true);
  };

  const handleSave = (saved: ProductFormBinding) => {
    const duplicate = value.bindings.some(
      (item) =>
        item.id !== saved.id &&
        item.formUid === saved.formUid &&
        item.type === saved.type &&
        item.when === saved.when &&
        item.status === saved.status,
    );
    if (duplicate) {
      void Swal.fire({
        title: "Already exists",
        text: "This form binding already exists. Change at least one field.",
        icon: "warning",
        confirmButtonColor: `var(--theme-primary)`,
      });
      return;
    }

    const exists = value.bindings.some((item) => item.id === saved.id);
    const nextBindings = exists
      ? value.bindings.map((item) => (item.id === saved.id ? saved : item))
      : [...value.bindings, saved];
    onChange({ bindings: nextBindings });
  };

  const handleRemove = (id: string) => {
    onChange({
      bindings: value.bindings.filter((item) => item.id !== id),
    });
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-[13px] font-semibold text-slate-900">
          Forms, consents and labs
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-slate-500">
            Patients only see consents that are missing or expired
          </span>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-slate-800"
          >
            + Bind form
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[12px]">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-500">
            <tr>
              <th className="px-5 py-2.5">Type</th>
              <th className="px-5 py-2.5">Form</th>
              <th className="px-5 py-2.5">Version</th>
              <th className="px-5 py-2.5">When</th>
              <th className="px-5 py-2.5">Status</th>
              <th className="px-5 py-2.5 text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {value.bindings.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-8 text-center text-[12px] text-slate-500"
                >
                  No forms or consents bound yet. Click{" "}
                  <span className="font-medium text-slate-700">Bind form</span>{" "}
                  to attach one.
                </td>
              </tr>
            ) : (
              value.bindings.map((binding) => (
                <tr key={binding.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 text-slate-600">{binding.type}</td>
                  <td className="px-5 py-3 font-medium text-slate-900">
                    {binding.formName}
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    {binding.versionLabel}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{binding.when}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadgeClass(
                        binding.status,
                      )}`}
                    >
                      {binding.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(binding)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Change
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 text-[11px]">
        <span className="text-slate-500">
          Screening uses intake answers and lab results
        </span>
        <Link
          href="/clinic/forms"
          className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
        >
          Manage templates in Forms
        </Link>
      </div>

      <ProductFormBindingDrawer
        open={drawerOpen}
        initialBinding={editingBinding}
        availableForms={availableForms}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSave}
        onRemove={handleRemove}
      />
    </div>
  );
}
