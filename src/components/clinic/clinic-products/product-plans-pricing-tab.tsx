"use client";

import { useMemo, useState } from "react";
import type {
  BillingCadence,
  ProductPlan,
  ProductPlansPricingState,
} from "./types";

type ProductPlansPricingTabProps = {
  value: ProductPlansPricingState;
  onChange: (next: ProductPlansPricingState) => void;
};

function formatCurrencyFromCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function billingLabelFor(billing: BillingCadence): string {
  if (billing === "MONTHLY_SUBSCRIPTION") return "Monthly subscription";
  if (billing === "UPFRONT_3_MONTHS") return "Upfront, renews every 3 months";
  return "Upfront, renews every 6 months";
}

function computePlanMetrics(patientPriceCents: number, durationMonths: number) {
  const safeMonths = Math.max(1, durationMonths);
  const perMonthCents = Math.round(patientPriceCents / safeMonths);
  return { perMonthCents };
}

export function ProductPlansPricingTab({
  value,
  onChange,
}: ProductPlansPricingTabProps) {
  const [editingPlan, setEditingPlan] = useState<ProductPlan | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const plans = useMemo(() => value.plans ?? [], [value.plans]);

  function updateField<K extends keyof ProductPlansPricingState>(
    key: K,
    nextVal: ProductPlansPricingState[K],
  ) {
    onChange({ ...value, [key]: nextVal });
  }

  function openNewPlanModal() {
    setIsCreating(true);
    setPlanError(null);
    setEditingPlan({
      id: `plan-${Date.now()}`,
      courseLabel: "1 month",
      durationMonths: 1,
      patientPriceCents: 0,
      perMonthCents: 0,
      billing: "MONTHLY_SUBSCRIPTION",
      billingLabel: "Monthly subscription",
      visibleOnStorefront: true,
      estPharmacyCostCents: null,
      shippingCostCents: null,
      marginDollars: null,
      marginPercent: null,
      activePatients: null,
    });
  }

  function handleSavePlan(draft: ProductPlan) {
    if (
      !draft.courseLabel.trim() ||
      draft.durationMonths < 1 ||
      draft.durationMonths > 120 ||
      draft.patientPriceCents < 1 ||
      draft.patientPriceCents > 999_999_999_999
    ) {
      setPlanError("Enter a course label, duration, and patient price.");
      return;
    }

    const metrics = computePlanMetrics(
      draft.patientPriceCents,
      draft.durationMonths,
    );
    const normalized: ProductPlan = {
      ...draft,
      perMonthCents: metrics.perMonthCents,
      billingLabel: billingLabelFor(draft.billing),
    };

    const exists = plans.some((p) => p.id === normalized.id);
    const nextPlans = exists
      ? plans.map((p) => (p.id === normalized.id ? normalized : p))
      : [...plans, normalized];

    updateField("plans", nextPlans);
    setEditingPlan(null);
    setIsCreating(false);
  }

  return (
    <div className="space-y-5">
      {/* Price lock banner */}
      <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-[12px] text-sky-950">
        <span
          aria-hidden="true"
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-sky-400 text-[11px] font-semibold text-sky-700"
        >
          i
        </span>
        <p>
          <span className="font-semibold">Price lock:</span> patients always pay
          the plan price. If the pharmacy changes cost or an order is rerouted,
          the patient is never re-charged.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-[11px] text-slate-600">
        Course duration, patient price, billing, and storefront visibility are
        saved. Pharmacy costs, margin, active-patient counts, and other payment
        settings are not configured yet.
      </div>

      {/* Plans table card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900">Plans</h2>
          <p className="text-[11px] text-slate-500">
            Card saved at checkout · charged after provider approval and
            pharmacy acceptance
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-195 border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
                <th className="py-2.5 pr-4">Course</th>
                <th className="py-2.5 px-4 text-right">Patient price</th>
                <th className="py-2.5 px-4 text-right">Per month</th>
                <th className="py-2.5 px-4">Billing</th>
                <th className="py-2.5 px-4 text-right">Est. pharmacy cost</th>
                <th className="py-2.5 px-4 text-right">Margin</th>
                <th className="py-2.5 px-4 text-right">Active patients</th>
                <th className="py-2.5 pl-4 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plans.map((plan) => (
                <tr key={plan.id} className="align-middle">
                  <td className="py-4 pr-4 font-semibold text-slate-900">
                    {plan.courseLabel}
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-slate-900">
                    {formatCurrencyFromCents(plan.patientPriceCents)}
                  </td>
                  <td className="py-4 px-4 text-right text-slate-700">
                    {formatCurrencyFromCents(plan.perMonthCents)}
                  </td>
                  <td className="py-4 px-4 text-slate-700">
                    {plan.billingLabel}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="font-medium text-slate-900">
                      {plan.estPharmacyCostCents === null
                        ? "—"
                        : formatCurrencyFromCents(plan.estPharmacyCostCents)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {plan.shippingCostCents === null
                        ? "Not configured"
                        : `incl. ${formatCurrencyFromCents(plan.shippingCostCents)} shipping`}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-emerald-700">
                    {plan.marginDollars === null || plan.marginPercent === null
                      ? "—"
                      : `$${plan.marginDollars.toFixed(2)} · ${plan.marginPercent}%`}
                  </td>
                  <td className="py-4 px-4 text-right font-medium text-slate-900">
                    {plan.activePatients ?? "—"}
                  </td>
                  <td className="py-4 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreating(false);
                        setPlanError(null);
                        setEditingPlan({ ...plan });
                      }}
                      className="h-8 rounded-md border border-slate-300 bg-white px-3 text-[11px] font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-[11px] text-slate-500">
            Pharmacy costs and patient counts will appear when configured.
          </p>
          <button
            type="button"
            onClick={openNewPlanModal}
            className="text-[12px] font-medium text-slate-900 hover:underline"
          >
            + Add plan
          </button>
        </div>
      </section>

      {/* Edit / Add Plan Modal */}
      {editingPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setEditingPlan(null);
              setIsCreating(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={isCreating ? "Add plan" : "Edit plan"}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900">
              {isCreating ? "Add plan" : `Edit ${editingPlan.courseLabel} plan`}
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-[11px] font-medium text-slate-700">
                Course label
                <input
                  type="text"
                  value={editingPlan.courseLabel}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      courseLabel: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-[12px] text-slate-900"
                />
              </label>

              <label className="block text-[11px] font-medium text-slate-700">
                Duration (months)
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={editingPlan.durationMonths}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      durationMonths: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-[12px] text-slate-900"
                />
              </label>

              <label className="block text-[11px] font-medium text-slate-700">
                Patient price (USD)
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="9999999999.99"
                  value={(editingPlan.patientPriceCents / 100).toFixed(2)}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      patientPriceCents: Math.round(
                        (Number(e.target.value) || 0) * 100,
                      ),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-[12px] text-slate-900"
                />
              </label>

              <label className="block text-[11px] font-medium text-slate-700">
                Billing cadence
                <select
                  value={editingPlan.billing}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      billing: e.target.value as BillingCadence,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-900"
                >
                  <option value="MONTHLY_SUBSCRIPTION">
                    Monthly subscription
                  </option>
                  <option value="UPFRONT_3_MONTHS">
                    Upfront, renews every 3 months
                  </option>
                  <option value="UPFRONT_6_MONTHS">
                    Upfront, renews every 6 months
                  </option>
                </select>
              </label>

              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={editingPlan.visibleOnStorefront}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      visibleOnStorefront: e.target.checked,
                    })
                  }
                  className="accent-slate-900"
                />
                Show on storefront
              </label>
            </div>

            {planError && (
              <p role="alert" className="mt-3 text-[11px] text-rose-700">
                {planError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingPlan(null);
                  setIsCreating(false);
                  setPlanError(null);
                }}
                className="h-9 rounded-md border border-slate-300 bg-white px-4 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSavePlan(editingPlan)}
                className="h-9 rounded-md bg-slate-900 px-4 text-[12px] font-medium text-white hover:bg-slate-800"
              >
                Save plan
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
