"use client";

import { useEffect, useState } from "react";
import type { ProviderGroupRow, ProviderGroupStatus } from "./types";

type ProviderGroupModalProps = {
  open: boolean;
  mode: "create" | "edit" | "view";
  initialGroup: ProviderGroupRow | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: { name: string; status: ProviderGroupStatus }) => Promise<void>;
};

export default function ProviderGroupModal({
  open,
  mode,
  initialGroup,
  submitting,
  onClose,
  onSubmit,
}: ProviderGroupModalProps) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<ProviderGroupStatus>("ACTIVE");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialGroup) {
      setName(initialGroup.name);
      setStatus(initialGroup.status);
    } else {
      setName("");
      setStatus("ACTIVE");
    }
  }, [open, initialGroup]);

  if (!open) return null;

  const isView = mode === "view";
  const title =
    mode === "create"
      ? "Add provider group"
      : mode === "edit"
        ? "Edit provider group"
        : "Provider group details";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isView) {
      onClose();
      return;
    }
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Group name must be at least 2 characters.");
      return;
    }
    setError(null);
    await onSubmit({ name: trimmed, status });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ×
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
              {error}
            </div>
          )}



          <div>
            <label className="block text-[11px] font-medium text-slate-700">
              Group name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isView || submitting}
              placeholder="e.g. Lone Star Clinical Group"
              className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-700">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProviderGroupStatus)}
              disabled={isView || submitting}
              className="mt-1.5 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 focus:border-slate-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-600"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
            >
              {isView ? "Close" : "Cancel"}
            </button>
            {!isView && (
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting
                  ? "Saving…"
                  : mode === "create"
                    ? "Create group"
                    : "Save changes"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
