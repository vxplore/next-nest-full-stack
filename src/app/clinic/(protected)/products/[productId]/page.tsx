import ProductEditorPage from "@/components/clinic/clinic-products/product-editor-page";
import type { ProductDetailTab } from "@/components/clinic/clinic-products/types";

const DETAIL_TABS: ProductDetailTab[] = [
  "overview",
  "plans_pricing",
  "medications_dosing",
  "forms_consents",
  "storefront_listing",
  "availability",
  "activity",
];

export default async function ClinicProductEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ productId }, query] = await Promise.all([params, searchParams]);
  const initialTab = DETAIL_TABS.find((tab) => tab === query.tab) ?? "overview";

  return (
    <ProductEditorPage
      mode="edit"
      productId={productId}
      initialTab={initialTab}
    />
  );
}
