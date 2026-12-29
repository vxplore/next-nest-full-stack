"use client";

import type { ProductAtAGlance } from "./types";

type ReadyToSellSidebarProps = {
  atAGlance?: ProductAtAGlance;
  onReviewStates?: () => void;
};

export default function ReadyToSellSidebar({
  atAGlance,
  onReviewStates,
}: ReadyToSellSidebarProps) {
  return (
    <aside className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Ready to sell?
          </h2>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            ! 1 to check
          </span>
        </div>

        <ul className="mt-4 space-y-3.5 text-[12px]">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-emerald-600">✓</span>
            <div>
              <div className="font-semibold text-slate-900">
                Pharmacy routing
              </div>
              <div className="text-slate-500">
                Crestline first, Northgate as backup
              </div>
            </div>
          </li>

          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-emerald-600">✓</span>
            <div>
              <div className="font-semibold text-slate-900">
                Intake and refill check-in
              </div>
              <div className="text-slate-500">
                GLP-1 intake v4 · Monthly check-in v2
              </div>
            </div>
          </li>

          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-emerald-600">✓</span>
            <div>
              <div className="font-semibold text-slate-900">Consents</div>
              <div className="text-slate-500">
                HIPAA, telehealth, GLP-1 program, membership
              </div>
            </div>
          </li>

          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-emerald-600">✓</span>
            <div>
              <div className="font-semibold text-slate-900">
                Provider coverage
              </div>
              <div className="text-slate-500">
                Zira network licensed in 47 states
              </div>
            </div>
          </li>

          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-amber-600">▲</span>
            <div>
              <div className="font-semibold text-slate-900">
                State availability
              </div>
              <div className="text-slate-500">
                12 states have no pharmacy route. Patients there join the
                waitlist.
              </div>
              {onReviewStates && (
                <button
                  type="button"
                  onClick={onReviewStates}
                  className="mt-1 font-medium text-slate-800 underline underline-offset-2 hover:text-slate-950"
                >
                  Review states
                </button>
              )}
            </div>
          </li>

          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-semibold text-emerald-600">✓</span>
            <div>
              <div className="font-semibold text-slate-900">Margin</div>
              <div className="text-slate-500">
                Lowest: 45% on 6-month plan
              </div>
            </div>
          </li>
        </ul>
      </div>

      {atAGlance && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="text-[13px] font-semibold text-slate-900">
            At a glance
          </h3>
          <dl className="mt-3 space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Active patients</dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {atAGlance.activePatients}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Sold last 30 days</dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {atAGlance.soldLast30Days}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Refill rate</dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                {atAGlance.refillRatePercent}%
              </dd>
            </div>
          </dl>
        </div>
      )}
    </aside>
  );
}
