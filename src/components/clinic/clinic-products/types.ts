export type ProductTab =
  | "products"
  | "storefront_studio"
  | "promo_codes"
  | "smart_upload";

export type StorefrontStatus =
  | "LIVE"
  | "HIDDEN"
  | "PENDING_APPROVAL"
  | "DRAFT";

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

export type ProductDetail = {
  id?: string;
  name: string;
  categoryLabel: string;
  sku: string;
  updatedMeta?: string;
  shortDescription: string;
  tags: string[];
  status: ProductStatus;
  atAGlance?: ProductAtAGlance;
};

export type CreateProductPayload = Omit<ProductDetail, "id" | "updatedMeta" | "atAGlance">;
export type UpdateProductPayload = Partial<CreateProductPayload>;
