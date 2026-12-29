"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createProduct,
  fetchProductCategories,
  fetchProductById,
  updateProduct,
} from "@/lib/api/clinic/products";
import ProductDetailTabs from "./product-detail-tabs";
import ProductOverviewForm from "./product-overview-form";
import ReadyToSellSidebar from "./ready-to-sell-sidebar";
import type { ProductCategory, ProductDetail, ProductDetailTab } from "./types";
import { ProductPlansPricingTab } from "./product-plans-pricing-tab";

const EMPTY_PRODUCT: ProductDetail = {
  name: "",
  categoryUid: "",
  categoryLabel: "",
  sku: "",
  shortDescription: "",
  tags: ["GLP-1", "Injection", "HSA/FSA"],
  status: "DRAFT",
  plansPricing: {
    plans: [],
  },
};

type ProductEditorPageProps = {
  mode: "create" | "edit";
  productId?: string;
  initialTab?: ProductDetailTab;
};

export default function ProductEditorPage({
  mode,
  productId,
  initialTab = "overview",
}: ProductEditorPageProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProductDetailTab>(initialTab);
  const [form, setForm] = useState<ProductDetail>(EMPTY_PRODUCT);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchProductCategories(controller.signal)
      .then((items) => {
        setCategories(items);
        setForm((current) => ({
          ...current,
          categoryUid: items.some((item) => item.uid === current.categoryUid)
            ? current.categoryUid
            : (items[0]?.uid ?? ""),
          categoryLabel:
            items.find((item) => item.uid === current.categoryUid)?.name ??
            items[0]?.name ??
            "",
        }));
        if (items.length === 0) {
          setError("No active program categories are available.");
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load product categories.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !productId) return;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);

    fetchProductById(productId, controller.signal)
      .then(setForm)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load product.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [mode, productId]);

  function productPayload() {
    return {
      name: form.name.trim(),
      categoryUid: form.categoryUid,
      sku: form.sku.trim(),
      shortDescription: form.shortDescription.trim(),
      tags: form.tags,
      status: form.status,
      plans: form.plansPricing.plans.map(
        ({
          id,
          courseLabel,
          durationMonths,
          patientPriceCents,
          billing,
          visibleOnStorefront,
        }) => ({
          id,
          courseLabel,
          durationMonths,
          patientPriceCents,
          billing,
          visibleOnStorefront,
        }),
      ),
    };
  }

  function validateForm() {
    if (!form.name.trim() || !form.categoryUid) {
      setError("Product name and category are required.");
      return false;
    }
    if (
      form.plansPricing.plans.some(
        (plan) =>
          !plan.courseLabel.trim() ||
          !Number.isInteger(plan.durationMonths) ||
          plan.durationMonths < 1 ||
          plan.durationMonths > 120 ||
          !Number.isInteger(plan.patientPriceCents) ||
          plan.patientPriceCents < 1 ||
          plan.patientPriceCents > 999_999_999_999,
      )
    ) {
      setError("Each plan needs a course label, duration, and patient price.");
      return false;
    }
    return true;
  }

  async function saveProduct() {
    if (mode === "create") return createProduct(productPayload());
    if (!productId) throw new Error("Product identifier is missing.");
    return updateProduct(productId, productPayload());
  }

  async function handleSave() {
    if (!validateForm()) return;

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const savedProduct = await saveProduct();
      if (mode === "create") {
        router.replace("/clinic/products");
      } else {
        setForm(savedProduct);
        setNotice("Changes saved.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAndNext() {
    if (mode !== "create" || !validateForm()) return;

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const product = await saveProduct();
      if (!product.id) {
        throw new Error("The product was created without an identifier.");
      }
      router.replace(
        `/clinic/products/${encodeURIComponent(product.id)}?tab=plans_pricing`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto  px-6 py-5">
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Link
                href="/clinic/products"
                className="text-[12px] font-medium text-slate-500 hover:text-slate-900"
              >
                ← Products
              </Link>

              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
                  {form.name.trim() ||
                    (mode === "create" ? "New product" : "Product")}
                </h1>
                {form.status === "LIVE" && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    Live on storefront
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-[12px] text-slate-500">
                {mode === "create"
                  ? `${form.categoryLabel}${form.sku ? ` · SKU ${form.sku}` : ""} · Draft`
                  : (form.updatedMeta ??
                    `${form.categoryLabel}${form.sku ? ` · SKU ${form.sku}` : ""}`)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("storefront_listing")}
                className="h-9 rounded-md border border-slate-300 bg-white px-3.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50"
              >
                Preview on storefront
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={
                  saving ||
                  loading ||
                  categoriesLoading ||
                  categories.length === 0
                }
                className="h-9 rounded-md bg-slate-900 px-4 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving…"
                  : mode === "create"
                    ? "Create product"
                    : "Save changes"}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2 text-[12px] text-rose-700"
            >
              {error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-[12px] text-emerald-800"
            >
              {notice}
            </div>
          )}

          <ProductDetailTabs activeTab={activeTab} onChange={setActiveTab} />

          {loading ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-[13px] text-slate-500">
              Loading product…
            </div>
          ) : activeTab === "overview" ? (
            <ProductOverviewForm
              value={form}
              categories={categories}
              onChange={setForm}
            />
          ) : activeTab === "plans_pricing" ? (
            <ProductPlansPricingTab
              value={form.plansPricing}
              onChange={(plansPricing) =>
                setForm((current) => ({ ...current, plansPricing }))
              }
            />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-6 text-[13px] text-slate-600">
              Configure{" "}
              <span className="font-semibold text-slate-900">
                {activeTab.replace("_", " ")}
              </span>{" "}
              after saving the product basics.
            </div>
          )}

          {mode === "create" && activeTab === "overview" && (
            <div className="flex justify-end border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={handleSaveAndNext}
                disabled={
                  saving ||
                  loading ||
                  categoriesLoading ||
                  categories.length === 0
                }
                className="h-9 rounded-md bg-slate-900 px-4 text-[13px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save and Next"}
              </button>
            </div>
          )}
        </div>

        <ReadyToSellSidebar
          atAGlance={mode === "edit" ? form.atAGlance : undefined}
          onReviewStates={() => setActiveTab("availability")}
        />
      </div>
    </div>
  );
}
