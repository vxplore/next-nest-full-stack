import {
  PaginatedProductsResponse,
  ProductsQueryParams,
  ProductTabCounts,
  CreateProductPayload,
  ProductDetail,
  UpdateProductPayload,
  ProductCategory,
  ProductFormOption,
} from "@/components/clinic/clinic-products/types";
import { api } from "../client";

const ENDPOINTS = {
  products: "/clinic/products",
  productCounts: "/clinic/products/counts",
  productCategories: "/clinic/products/categories",
  productForms: "/clinic/products/forms",
  productById: (id: string) => `/clinic/products/${encodeURIComponent(id)}`,
  createProduct: "/clinic/products",
} as const;

export async function fetchProductCategories(
  signal?: AbortSignal,
): Promise<ProductCategory[]> {
  const res = await api.get<ProductCategory[]>(ENDPOINTS.productCategories, {
    signal,
  });

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load product categories.");
  }

  return res.data;
}

export async function fetchProductForms(
  signal?: AbortSignal,
): Promise<ProductFormOption[]> {
  const res = await api.get<ProductFormOption[]>(ENDPOINTS.productForms, {
    signal,
  });

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load forms.");
  }

  return res.data;
}

export async function fetchProducts(
  params: ProductsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedProductsResponse> {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    tab: params.tab,
    category: params.category,
    storefront: params.storefront,
    readiness: params.readiness,
  });

  if (params.search.trim()) {
    qs.set("search", params.search.trim());
  }

  const res = await api.get<PaginatedProductsResponse>(
    `${ENDPOINTS.products}?${qs.toString()}`,
    { signal },
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load products.");
  }

  return res.data;
}

export async function fetchProductTabCounts(
  signal?: AbortSignal,
): Promise<ProductTabCounts> {
  const res = await api.get<ProductTabCounts>(ENDPOINTS.productCounts, {
    signal,
  });

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load product counts.");
  }

  return res.data;
}

export async function fetchProductById(
  productId: string,
  signal?: AbortSignal,
): Promise<ProductDetail> {
  const res = await api.get<ProductDetail>(ENDPOINTS.productById(productId), {
    signal,
  });

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load product.");
  }

  return res.data;
}

export async function createProduct(
  payload: CreateProductPayload,
): Promise<ProductDetail> {
  const res = await api.post<ProductDetail>(ENDPOINTS.createProduct, payload);

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to create product.");
  }

  return res.data;
}

export async function updateProduct(
  productId: string,
  payload: UpdateProductPayload,
): Promise<ProductDetail> {
  const res = await api.patch<ProductDetail>(
    ENDPOINTS.productById(productId),
    payload,
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to save product changes.");
  }

  return res.data;
}
