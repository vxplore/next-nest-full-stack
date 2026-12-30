"use client";

import { useEffect, useState } from "react";
import type { ProductFormBinding, ProductFormOption } from "./types";

const BINDING_TYPES = ["Intake", "Refill check-in", "Consent", "Lab"];
const WHEN_OPTIONS = [
  "First visit",
  "Before each refill",
  "Every 12 months",
  "If none in last 12 months",
];
const STATUS_OPTIONS = ["Published", "Required", "Draft"];

type ProductFormBindingDrawerProps = {
  open: boolean;
  initialBinding: ProductFormBinding | null;
  availableForms: ProductFormOption[];
  onClose: () => void;
  onSave: (binding: ProductFormBinding) => void;
  onRemove?: (id: string) => void;
};

export default function ProductFormBindingDrawer({
  open,
  initialBinding,
  availableForms,
  onClose,
  onSave,
  onRemove,
}: ProductFormBindingDrawerProps) {
  const [type, setType] = useState("Intake");
  const [formUid, setFormUid] = useState("");
  const [when, setWhen] = useState("First visit");
  const [status, setStatus] = useState("Published");

  useEffect(() => {
    if (!open) return;
    if (initialBinding) {
      setType(initialBinding.type);
      setFormUid(initialBinding.formUid);
      setWhen(initialBinding.when);
      setStatus(initialBinding.status);
    } else {
      setType("Intake");
      setFormUid(availableForms[0]?.uid ?? "");
      setWhen("First visit");
      setStatus("Published");
    }
  }, [open, initialBinding, availableForms]);

  if (!open) return null;

  const selectedForm = availableForms.find((f) => f.uid === formUid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUid) return;

    onSave({
      id: initialBinding?.id ?? `temp-${Date.now()}`,
      formUid,
      type,
      formName: selectedForm?.name ?? initialBinding?.formName ?? formUid,
      versionLabel:
        selectedForm?.versionLabel ?? initialBinding?.versionLabel ?? "—",
      when: when.trim() || "First visit",
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-900">
              {initialBinding ? "Change bound form" : "Bind form or consent"}
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Select a form template and configure when patients complete it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <span aria-hidden="true" className="text-base leading-none">
              ×
            </span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col justify-between overflow-y-auto p-5"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-700">
                Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none"
              >
                {BINDING_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700">
                Form <span className="text-rose-500">*</span>
              </label>
              <select
                value={formUid}
                onChange={(e) => setFormUid(e.target.value)}
                required
                className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none"
              >
                <option value="" disabled>
                  {availableForms.length
                    ? "Select a form"
                    : "No active forms found"}
                </option>
                {availableForms.map((form) => (
                  <option key={form.uid} value={form.uid}>
                    {form.name} ({form.versionLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700">
                When <span className="text-rose-500">*</span>
              </label>
              <select
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none"
              >
                {WHEN_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            {initialBinding && onRemove ? (
              <button
                type="button"
                onClick={() => {
                  onRemove(initialBinding.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-1.5 text-[12px] font-medium text-rose-600 hover:bg-rose-50"
              >
                Remove
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!formUid}
                className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {initialBinding ? "Update" : "Bind form"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
