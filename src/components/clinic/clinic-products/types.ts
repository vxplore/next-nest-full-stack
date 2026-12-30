export type ProductTab =
  "products" | "storefront_studio" | "promo_codes" | "smart_upload";

export type StorefrontStatus = "LIVE" | "HIDDEN" | "PENDING_APPROVAL" | "DRAFT";

export type ReadinessTone = "success" | "warning" | "neutral" | "danger";

export type ProductRow = {
  id: string;
  name: string;
  categoryLabel: string;
  medicationsSummary: string;
  plansSummary: string;
  fromPriceLabel: string;
  storefront: StorefrontStatus;
  activePatients: number | null;
  readinessLabel: string;
  readinessTone: ReadinessTone;
};

export type ProductTabCounts = {
  products: number;
  promoCodes: number;
};

export type ProductSummaryCounts = {
  liveOnStorefront: number;
  notLive: number;
};

export type ProductFacets = {
  categories: string[];
  storefronts: Array<"Any" | StorefrontStatus>;
  readiness: string[];
};

export type PaginatedProductsResponse = {
  data: ProductRow[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: ProductSummaryCounts;
  facets: ProductFacets;
};

export type ProductsQueryParams = {
  page: number;
  limit: number;
  tab: ProductTab;
  search: string;
  category: string;
  storefront: string;
  readiness: string;
};

export type ProductDetailTab =
  | "overview"
  | "plans_pricing"
  | "medications_dosing"
  | "forms_consents"
  | "storefront_listing"
  | "availability"
  | "activity";

export type ProductStatus = "LIVE" | "INVITE_ONLY" | "DRAFT";

export type ProductAtAGlance = {
  activePatients: number;
  soldLast30Days: number;
  refillRatePercent: number;
};

export type ProductFormOption = {
  uid: string;
  name: string;
  category: string;
  versionLabel: string;
  status: string;
};

export type ProductFormBinding = {
  id: string;
  formUid: string;
  type: string;
  formName: string;
  versionLabel: string;
  when: string;
  status: string;
};

export type ProductFormsConsentsState = {
  bindings: ProductFormBinding[];
};

export type ProductDetail = {
  id?: string;
  name: string;
  categoryUid: string;
  categoryLabel: string;
  sku: string;
  updatedMeta?: string;
  shortDescription: string;
  tags: string[];
  status: ProductStatus;
  plansPricing: ProductPlansPricingState;
  formsConsents?: ProductFormsConsentsState;
  atAGlance?: ProductAtAGlance;
};

export type ProductCategory = {
  uid: string;
  name: string;
};

export type CreateProductPayload = {
  name: string;
  categoryUid: string;
  sku: string;
  shortDescription: string;
  tags: string[];
  status: ProductStatus;
  plans: ProductPlanInput[];
  forms?: Array<{
    id?: string;
    formUid: string;
    type: string;
    when: string;
    status?: string;
  }>;
};
export type UpdateProductPayload = Partial<CreateProductPayload>;

export type BillingCadence =
  "MONTHLY_SUBSCRIPTION" | "UPFRONT_3_MONTHS" | "UPFRONT_6_MONTHS";

export type ProductPlan = {
  id: string;
  courseLabel: string; // e.g. "1 month", "3 months", "6 months"
  durationMonths: number;
  patientPriceCents: number;
  perMonthCents: number;
  billing: BillingCadence;
  billingLabel: string; // e.g. "Monthly subscription", "Upfront, renews every 3 months"
  visibleOnStorefront: boolean;
  estPharmacyCostCents: number | null;
  shippingCostCents: number | null;
  marginDollars: number | null;
  marginPercent: number | null;
  activePatients: number | null;
};

export type ProductPlanInput = Pick<
  ProductPlan,
  | "courseLabel"
  | "durationMonths"
  | "patientPriceCents"
  | "billing"
  | "visibleOnStorefront"
> & { id?: string };

export type ProductPlansPricingState = {
  plans: ProductPlan[];
};
