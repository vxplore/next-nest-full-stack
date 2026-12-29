"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProductFacets,
  ProductRow,
  ProductSummaryCounts,
  ProductTab,
  ProductTabCounts,
} from "@/components/clinic/clinic-products/types";
import {
  fetchProducts,
  fetchProductTabCounts,
} from "@/lib/api/clinic/products";
import ProductsTabs from "@/components/clinic/clinic-products/products-tabs";
import ProductsToolbar from "@/components/clinic/clinic-products/products-toolbar";
import ProductsTable from "@/components/clinic/clinic-products/products-table";

const DEFAULT_FACETS: ProductFacets = {
  categories: [
    "GLP-1 weight loss",
    "Peptides",
    "TRT / hormones",
    "Hair",
    "Sexual health",
    "Skin",
    "Labs",
  ],
  storefronts: ["Any", "LIVE", "HIDDEN", "PENDING_APPROVAL", "DRAFT"],
  readiness: [
    "Ready",
    "States unavailable",
    "Margin < 10%",
    "Backordered",
    "Waiting on network",
    "No intake form",
  ],
};

export default function ClinicProductsPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ProductTab>("products");
  const [tabCounts, setTabCounts] = useState<ProductTabCounts>({
    products: 0,
    promoCodes: 0,
  });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [storefront, setStorefront] = useState("Any");
  const [readiness, setReadiness] = useState("Any");
  const [page, setPage] = useState(1);
  const limit = 10;

  const [rows, setRows] = useState<ProductRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [facets, setFacets] = useState<ProductFacets>(DEFAULT_FACETS);
  const [summary, setSummary] = useState<ProductSummaryCounts>({
    liveOnStorefront: 0,
    notLive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchProductTabCounts(controller.signal)
      .then(setTabCounts)
      .catch(() => {
        // Keep default counts if the counts endpoint is not wired yet
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);

    fetchProducts(
      {
        page,
        limit,
        tab: activeTab,
        search: debouncedSearch,
        category,
        storefront,
        readiness,
      },
      controller.signal,
    )
      .then((res) => {
        setRows(res.data);
        setTotal(res.meta.total);
        setTotalPages(res.meta.totalPages);
        setSummary(res.summary);
        if (res.facets) setFacets(res.facets);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load products.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, debouncedSearch, category, storefront, readiness, page]);

  return (
    <section className="space-y-5 p-6">
      <ProductsTabs
        activeTab={activeTab}
        counts={tabCounts}
        onChange={(tab) => {
          setActiveTab(tab);
          setPage(1);
        }}
      />

      <ProductsToolbar
        search={search}
        category={category}
        storefront={storefront}
        readiness={readiness}
        facets={facets}
        summary={summary}
        onSearchChange={setSearch}
        onCategoryChange={(value) => {
          setCategory(value);
          setPage(1);
        }}
        onStorefrontChange={(value) => {
          setStorefront(value);
          setPage(1);
        }}
        onReadinessChange={(value) => {
          setReadiness(value);
          setPage(1);
        }}
        onSmartUploadClick={() => setActiveTab("smart_upload")}
        onNewProductClick={() => router.push("/clinic/products/new")}
      />

      <ProductsTable
        rows={rows}
        loading={loading}
        error={error}
        page={page}
        limit={limit}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onEdit={(productId) =>
          router.push(`/clinic/products/${encodeURIComponent(productId)}`)
        }
      />
    </section>
  );
}
