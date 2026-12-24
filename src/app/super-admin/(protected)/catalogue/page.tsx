"use client";

import {
  Alert,
  Group,
  Loader,
  Modal,
  Select,
  Text,
  TextInput,
} from "@mantine/core";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import { ApiError, api } from "@/lib/api/super-admin/client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ProgramStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
type ProgramVersionStatus = "DRAFT" | "PUBLISHED" | "RETIRED" | "ARCHIVED";
type ProgramListItem = {
  id: number;
  uid: string;
  centralAccountUid: string | null;
  organizationUid: string | null;
  ownerType: "PLATFORM" | "ORGANIZATION";
  categoryUid: string;
  categoryCode: string;
  name: string;
  status: ProgramStatus;
  createdBy: string | null;
  createdByUserType: string | null;
  updatedBy: string | null;
  updatedByUserType: string | null;
  createdAt: string;
  updatedAt: string;
  category: string;
  latestVersion: number | null;
  latestVersionStatus: ProgramVersionStatus | null;
  activeCenters: number;
  coursesLabel?: string | null;
  intakeCheckInLabel?: string | null;
};

type ProgramListResponse = {
  items: ProgramListItem[];
  total: number;
};

type ProgramCategory = {
  id?: number;
  uid: string;
  code: string;
  name: string;
  status: "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string | null;
  createdByUserType?: string | null;
  updatedBy?: string | null;
  updatedByUserType?: string | null;
  programCount?: number;
};
type ProgramCategoriesResponse = ProgramCategory[];
type CreateProgramResponse = { uid: string; name: string };

const statusLabels: Record<ProgramStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Published",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

const statusPillClasses: Record<ProgramStatus, string> = {
  DRAFT: "border-slate-200 bg-slate-50 text-slate-600",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  INACTIVE: "border-slate-200 bg-slate-100 text-slate-600",
  ARCHIVED: "border-slate-200 bg-slate-100 text-slate-500",
};

const categoryPillPalette = [
  "bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/70",
  "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/70",
  "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/70",
  "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/70",
  "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70",
];

function getCategoryPillClass(category: string) {
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash * 31 + category.charCodeAt(i)) | 0;
  }
  return categoryPillPalette[Math.abs(hash) % categoryPillPalette.length];
}

function formatVersionStatus(status: ProgramVersionStatus | null) {
  if (!status) return null;
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export default function CataloguePage() {
  const [programs, setPrograms] = useState<ProgramListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [allCategories, setAllCategories] = useState<ProgramCategory[]>([]);
  const [categoryListLoading, setCategoryListLoading] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryStatusFilter, setCategoryStatusFilter] = useState("ALL");
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryPageSize, setCategoryPageSize] = useState(10);
  const [categoryListError, setCategoryListError] = useState<string | null>(
    null,
  );
  const [viewCategory, setViewCategory] = useState<ProgramCategory | null>(
    null,
  );
  const [editingCategory, setEditingCategory] =
    useState<ProgramCategory | null>(null);
  const [deletingCategoryUid, setDeletingCategoryUid] = useState<string | null>(
    null,
  );
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoryCode, setCategoryCode] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryStatus, setCategoryStatus] = useState<string | null>("ACTIVE");
  const [categoryCreateError, setCategoryCreateError] = useState<string | null>(
    null,
  );
  const [categoryCreating, setCategoryCreating] = useState(false);
  const [programName, setProgramName] = useState("");
  const [categoryUid, setCategoryUid] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.set("search", trimmedSearch);
      if (statusFilter && statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }

      try {
        const response = await api.get<ProgramListResponse>(
          `/admin/programs${params.size ? `?${params.toString()}` : ""}`,
          { signal: controller.signal },
        );
        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error("The programs API returned an invalid response.");
        }
        setPrograms(response.data.items);
        setTotal(response.data.total);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load programs.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, statusFilter, reloadKey]);

  useEffect(() => {
    if (!createModalOpen) return;

    const controller = new AbortController();
    api
      .get<ProgramCategoriesResponse>("/admin/programs/categories", {
        signal: controller.signal,
      })
      .then((response) => {
        if (!response.success || !Array.isArray(response.data)) {
          throw new Error("The categories API returned an invalid response.");
        }
        setCategories(response.data);
        setCategoryUid(
          (current) =>
            current ??
            response.data?.find((category) => category.status === "ACTIVE")
              ?.uid ??
            null,
        );
        setCategoriesLoaded(true);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return;
        setCategoriesLoaded(true);
        setCategoriesError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : "Unable to load program categories.",
        );
      });

    return () => controller.abort();
  }, [createModalOpen]);

  async function loadAllCategories() {
    setCategoryListLoading(true);
    setCategoryListError(null);
    try {
      const response = await api.get<ProgramCategory[]>(
        "/admin/programs/categories/all",
      );
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error("The categories API returned an invalid response.");
      }
      setAllCategories(response.data);
    } catch (requestError) {
      setCategoryListError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to load categories.",
      );
    } finally {
      setCategoryListLoading(false);
    }
  }

  async function handleUpdateCategory() {
    if (!editingCategory) return;
    const code = categoryCode.trim().toUpperCase();
    const name = categoryName.trim();
    if (!code || !name || !categoryStatus) {
      setCategoryCreateError("Enter a code and name, and choose a status.");
      return;
    }
    if (!/^[A-Z0-9]+(?:_[A-Z0-9]+)*$/.test(code)) {
      setCategoryCreateError(
        "Use uppercase letters, numbers, and underscores (for example, WEIGHT_LOSS).",
      );
      return;
    }

    setCategoryCreating(true);
    setCategoryCreateError(null);
    try {
      const response = await api.patch<ProgramCategory>(
        `/admin/programs/categories/${encodeURIComponent(editingCategory.uid)}`,
        { code, name, status: categoryStatus },
      );
      if (!response.success || !response.data?.uid) {
        throw new Error("The categories API returned an invalid response.");
      }
      const updatedCategory = response.data;
      setAllCategories((current) =>
        current
          .map((category) =>
            category.uid === updatedCategory.uid ? updatedCategory : category,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setCategories((current) => {
        const activeCategories = current.filter(
          (category) => category.uid !== updatedCategory.uid,
        );
        return updatedCategory.status === "ACTIVE"
          ? [...activeCategories, updatedCategory].sort((a, b) =>
              a.name.localeCompare(b.name),
            )
          : activeCategories;
      });
      setEditingCategory(null);
      setCategoryModalOpen(false);
      setCreatedMessage(`Category “${updatedCategory.name}” updated.`);
    } catch (requestError) {
      setCategoryCreateError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to update the category.",
      );
    } finally {
      setCategoryCreating(false);
    }
  }

  async function handleDeleteCategory(category: ProgramCategory) {
    const usage = category.programCount ?? 0;
    const confirmation = window.confirm(
      usage > 0
        ? `This category is used by ${usage} program${usage === 1 ? "" : "s"}. Deleting it will deactivate it while preserving existing programs. Continue?`
        : `Deactivate category “${category.name}”?`,
    );
    if (!confirmation) return;

    setDeletingCategoryUid(category.uid);
    setCategoryListError(null);
    try {
      const response = await api.delete<{ uid: string; status: string }>(
        `/admin/programs/categories/${encodeURIComponent(category.uid)}`,
      );
      if (!response.success || !response.data?.uid) {
        throw new Error("The categories API returned an invalid response.");
      }
      setAllCategories((current) =>
        current.map((item) =>
          item.uid === category.uid ? { ...item, status: "INACTIVE" } : item,
        ),
      );
      setCategories((current) =>
        current.filter((item) => item.uid !== category.uid),
      );
      setCategoryUid((current) => (current === category.uid ? null : current));
      setCreatedMessage(`Category “${category.name}” deactivated.`);
    } catch (requestError) {
      setCategoryListError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to deactivate the category.",
      );
    } finally {
      setDeletingCategoryUid(null);
    }
  }

  async function handleCreateCategory() {
    const code = categoryCode.trim().toUpperCase();
    const name = categoryName.trim();
    if (!code || !name || !categoryStatus) {
      setCategoryCreateError("Enter a code and name, and choose a status.");
      return;
    }
    if (!/^[A-Z0-9]+(?:_[A-Z0-9]+)*$/.test(code)) {
      setCategoryCreateError(
        "Use uppercase letters, numbers, and underscores (for example, WEIGHT_LOSS).",
      );
      return;
    }

    setCategoryCreating(true);
    setCategoryCreateError(null);
    try {
      const response = await api.post<ProgramCategory>(
        "/admin/programs/categories",
        {
          code,
          name,
          status: categoryStatus,
        },
      );
      if (!response.success || !response.data?.uid) {
        throw new Error("The categories API returned an invalid response.");
      }

      const newCategory = response.data;
      setCategories((current) =>
        newCategory.status === "ACTIVE"
          ? [...current, newCategory].sort((a, b) =>
              a.name.localeCompare(b.name),
            )
          : current,
      );
      setAllCategories((current) =>
        [...current, newCategory].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setReloadKey((key) => key + 1);
      setCategoryUid(newCategory.status === "ACTIVE" ? newCategory.uid : null);
      setCategoryCode("");
      setCategoryName("");
      setCategoryStatus("ACTIVE");
      setCategoryModalOpen(false);
      setCreatedMessage(`Category “${newCategory.name}” created.`);
    } catch (requestError) {
      setCategoryCreateError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to create the category.",
      );
    } finally {
      setCategoryCreating(false);
    }
  }

  async function handleCreateProgram() {
    const trimmedName = programName.trim();
    if (!trimmedName || !categoryUid) {
      setCreateError("Enter a program name and select a category.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const response = await api.post<CreateProgramResponse>(
        "/admin/programs",
        {
          name: trimmedName,
          programCategoryUid: categoryUid,
        },
      );
      if (!response.success || !response.data?.uid) {
        throw new Error("The programs API returned an invalid response.");
      }

      setCreatedMessage(`Draft program “${response.data.name}” created.`);
      setCreateModalOpen(false);
      setProgramName("");
      setCategoryUid(null);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setCreateError(
        requestError instanceof ApiError
          ? requestError.message
          : requestError instanceof Error
            ? requestError.message
            : "Unable to create the program.",
      );
    } finally {
      setCreating(false);
    }
  }

  const filteredCategories = useMemo(() => {
    const normalizedSearch = categorySearch.trim().toLocaleLowerCase();
    return allCategories.filter((category) => {
      const matchesSearch =
        !normalizedSearch ||
        category.name.toLocaleLowerCase().includes(normalizedSearch) ||
        category.code.toLocaleLowerCase().includes(normalizedSearch) ||
        category.uid.toLocaleLowerCase().includes(normalizedSearch);
      const matchesStatus =
        categoryStatusFilter === "ALL" ||
        category.status === categoryStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allCategories, categorySearch, categoryStatusFilter]);
  const categoryPageCount = Math.max(
    1,
    Math.ceil(filteredCategories.length / categoryPageSize),
  );
  const currentCategoryPage = Math.min(categoryPage, categoryPageCount);
  const paginatedCategories = filteredCategories.slice(
    (currentCategoryPage - 1) * categoryPageSize,
    currentCategoryPage * categoryPageSize,
  );

  const summary = useMemo(
    () => ({
      drafts: programs.filter((program) => program.status === "DRAFT").length,
    }),
    [programs],
  );

  return (
    <div className="mx-auto w-full  space-y-2">
      {/* Header matching screenshot */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <p className="text-[11px] font-medium tracking-[0.01em] text-slate-500">
            Platform admin &rsaquo; Catalogue &amp; pricing
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900">
              Programs
            </h1>
            <span className="text-[12px] text-slate-500">
              {loading
                ? "Loading programs..."
                : `${total.toLocaleString()} programs · ${summary.drafts} drafts`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setCategoryManagerOpen(true);
              void loadAllCategories();
            }}
          >
            Categories
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setEditingCategory(null);
              setCategoryCode("");
              setCategoryName("");
              setCategoryStatus("ACTIVE");
              setCategoryCreateError(null);
              setCategoryModalOpen(true);
            }}
          >
            <IconPlus size={14} stroke={2.2} />
            Add category
          </button>
          <Link
            href="/admin/catalogue/medications"
            className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3.5 text-[12px] font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            Medications &amp; offers
          </Link>
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0f172a] px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setCreateError(null);
              setCreatedMessage(null);
              setCreateModalOpen(true);
            }}
          >
            <IconPlus size={14} stroke={2.2} />
            New program
          </button>
        </div>
      </div>

      {createdMessage && (
        <Alert color="green" title="Catalogue updated">
          <Group justify="space-between" align="center">
            <Text size="sm">{createdMessage}</Text>
            <button
              type="button"
              className="rounded-md border border-emerald-600 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
              onClick={() => setCreatedMessage(null)}
            >
              Dismiss
            </button>
          </Group>
        </Alert>
      )}

      {error && (
        <Alert color="red" title="Unable to load programs">
          <Group justify="space-between" align="center">
            <Text size="sm">{error}</Text>
            <button
              type="button"
              className="rounded-md border border-red-600 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </button>
          </Group>
        </Alert>
      )}

      <Modal
        opened={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        title="Program categories"
        centered
        size="xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Text fw={600} size="sm">
                Category directory
              </Text>
              <Text c="dimmed" size="xs" mt={4}>
                View and manage the categories used to organize catalogue
                programs.
              </Text>
            </div>
            <button
              type="button"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0f172a] px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800"
              onClick={() => {
                setEditingCategory(null);
                setCategoryCode("");
                setCategoryName("");
                setCategoryStatus("ACTIVE");
                setCategoryCreateError(null);
                setCategoryModalOpen(true);
              }}
            >
              <IconPlus size={14} />
              Add category
            </button>
          </div>

          {categoryListError && (
            <Alert color="red" title="Unable to manage categories">
              {categoryListError}
            </Alert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border border-b-0 border-slate-200 bg-slate-50/70 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-60">
                <IconSearch
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  aria-label="Search categories"
                  placeholder="Search name, code, or UID"
                  value={categorySearch}
                  onChange={(event) => {
                    setCategorySearch(event.currentTarget.value);
                    setCategoryPage(1);
                  }}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter categories by status"
                value={categoryStatusFilter}
                onChange={(event) => {
                  setCategoryStatusFilter(event.currentTarget.value);
                  setCategoryPage(1);
                }}
                className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
              >
                <option value="ALL">Status: All</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="PENDING">Pending</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
            <span className="text-[11px] text-slate-500">
              {filteredCategories.length} categor
              {filteredCategories.length === 1 ? "y" : "ies"}
            </span>
          </div>

          <div className="overflow-x-auto rounded-b-lg border border-slate-200">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Programs</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categoryListLoading ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        <Loader size="sm" /> Loading categories...
                      </span>
                    </td>
                  </tr>
                ) : paginatedCategories.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      {categorySearch || categoryStatusFilter !== "ALL"
                        ? "No categories match these filters."
                        : "No categories have been created yet."}
                    </td>
                  </tr>
                ) : (
                  paginatedCategories.map((category) => (
                    <tr key={category.uid} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-medium text-slate-900">
                        <div>{category.name}</div>
                        <div className="mt-0.5 font-mono text-[10px] font-normal text-slate-400">
                          {category.uid}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-600">
                        {category.code}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-slate-600">
                        {category.programCount ?? 0}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${category.status === "ACTIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-100 text-slate-600"}`}
                        >
                          {category.status === "ACTIVE"
                            ? "Active"
                            : category.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
                            onClick={() => setViewCategory(category)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
                            onClick={() => {
                              setEditingCategory(category);
                              setCategoryCode(category.code);
                              setCategoryName(category.name);
                              setCategoryStatus(category.status ?? "ACTIVE");
                              setCategoryCreateError(null);
                              setCategoryModalOpen(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded border border-rose-200 px-2 py-1 text-[11px] text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={
                              category.status !== "ACTIVE" ||
                              deletingCategoryUid === category.uid
                            }
                            onClick={() => void handleDeleteCategory(category)}
                          >
                            {deletingCategoryUid === category.uid
                              ? "Working..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
            <span>
              {filteredCategories.length === 0
                ? "Showing 0 categories"
                : `Showing ${(currentCategoryPage - 1) * categoryPageSize + 1}–${Math.min(currentCategoryPage * categoryPageSize, filteredCategories.length)} of ${filteredCategories.length}`}
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor="category-page-size" className="text-slate-500">
                Rows per page
              </label>
              <select
                id="category-page-size"
                value={categoryPageSize}
                onChange={(event) => {
                  setCategoryPageSize(Number(event.currentTarget.value));
                  setCategoryPage(1);
                }}
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <button
                type="button"
                className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={currentCategoryPage <= 1}
                onClick={() => setCategoryPage((page) => Math.max(1, page - 1))}
              >
                Previous
              </button>
              <span className="tabular-nums">
                {currentCategoryPage} / {categoryPageCount}
              </span>
              <button
                type="button"
                className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={currentCategoryPage >= categoryPageCount}
                onClick={() =>
                  setCategoryPage((page) =>
                    Math.min(categoryPageCount, page + 1),
                  )
                }
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        opened={viewCategory !== null}
        onClose={() => setViewCategory(null)}
        title="Category details"
        centered
        size="md"
      >
        {viewCategory && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-900">
                {viewCategory.name}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500">
                {viewCategory.code}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <dt className="text-slate-500">Status</dt>
              <dd className="text-right font-medium text-slate-800">
                {viewCategory.status}
              </dd>
              <dt className="text-slate-500">Programs using category</dt>
              <dd className="text-right font-medium text-slate-800">
                {viewCategory.programCount ?? 0}
              </dd>
              <dt className="text-slate-500">Category UID</dt>
              <dd className="break-all text-right font-mono text-[10px] text-slate-600">
                {viewCategory.uid}
              </dd>
              {viewCategory.createdAt && (
                <>
                  <dt className="text-slate-500">Created</dt>
                  <dd className="text-right text-slate-700">
                    {new Date(viewCategory.createdAt).toLocaleString()}
                  </dd>
                </>
              )}
              {viewCategory.updatedAt && (
                <>
                  <dt className="text-slate-500">Last updated</dt>
                  <dd className="text-right text-slate-700">
                    {new Date(viewCategory.updatedAt).toLocaleString()}
                  </dd>
                </>
              )}
              {viewCategory.createdBy && (
                <>
                  <dt className="text-slate-500">Created by</dt>
                  <dd className="text-right font-mono text-[10px] text-slate-600">
                    {viewCategory.createdBy} ({viewCategory.createdByUserType})
                  </dd>
                </>
              )}
              {viewCategory.updatedBy && (
                <>
                  <dt className="text-slate-500">Updated by</dt>
                  <dd className="text-right font-mono text-[10px] text-slate-600">
                    {viewCategory.updatedBy} ({viewCategory.updatedByUserType})
                  </dd>
                </>
              )}
            </dl>
          </div>
        )}
      </Modal>

      <Modal
        opened={categoryModalOpen}
        onClose={() => {
          if (!categoryCreating) setCategoryModalOpen(false);
        }}
        title={
          editingCategory ? "Edit program category" : "Add program category"
        }
        centered
        size="md"
        closeOnClickOutside={!categoryCreating}
        closeOnEscape={!categoryCreating}
      >
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void (editingCategory
              ? handleUpdateCategory()
              : handleCreateCategory());
          }}
        >
          <div>
            <Text fw={600} size="sm">
              {editingCategory ? "Update category details" : "Category details"}
            </Text>
            <Text c="dimmed" size="xs" mt={4}>
              Categories organize platform programs and help clinics find the
              right offering.
            </Text>
          </div>

          <TextInput
            label="Category name"
            placeholder="e.g. Weight management"
            description="Use a clear name that administrators and clinics will recognize."
            value={categoryName}
            maxLength={150}
            required
            disabled={categoryCreating}
            onChange={(event) => setCategoryName(event.currentTarget.value)}
          />
          <TextInput
            label="Category code"
            placeholder="e.g. WEIGHT_MANAGEMENT"
            description="Unique identifier; uppercase letters, numbers and underscores only."
            value={categoryCode}
            maxLength={100}
            required
            disabled={categoryCreating}
            onChange={(event) =>
              setCategoryCode(event.currentTarget.value.toUpperCase())
            }
          />
          <Select
            label="Status"
            description="Only active categories can be selected for new programs."
            data={[
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
              { value: "PENDING", label: "Pending" },
              { value: "SUSPENDED", label: "Suspended" },
            ]}
            value={categoryStatus}
            allowDeselect={false}
            required
            disabled={categoryCreating}
            onChange={setCategoryStatus}
          />

          {categoryCreateError && (
            <Alert
              color="red"
              title={
                editingCategory
                  ? "Unable to update category"
                  : "Unable to create category"
              }
            >
              {categoryCreateError}
            </Alert>
          )}

          <Group justify="space-between" pt="xs">
            <Text c="dimmed" size="xs">
              Code and name must be unique.
            </Text>
            <Group gap="sm">
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                disabled={categoryCreating}
                onClick={() => setCategoryModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-[#0f172a] px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  categoryCreating ||
                  !categoryName.trim() ||
                  !categoryCode.trim() ||
                  !categoryStatus
                }
              >
                {categoryCreating && <Loader size="xs" color="white" />}
                {editingCategory ? "Save changes" : "Create category"}
              </button>
            </Group>
          </Group>
        </form>
      </Modal>

      <Modal
        opened={createModalOpen}
        onClose={() => {
          if (!creating) setCreateModalOpen(false);
        }}
        title="New program"
        centered
        closeOnClickOutside={!creating}
        closeOnEscape={!creating}
      >
        <div className="space-y-4">
          <Text c="dimmed" size="sm">
            Create a platform-owned draft program and its initial draft version.
          </Text>

          {categoriesError && (
            <Alert color="red" title="Unable to load categories">
              {categoriesError}
            </Alert>
          )}

          {categoriesLoaded && !categoriesError && categories.length === 0 && (
            <Alert color="yellow" title="No active categories available">
              An active program category must be configured before a program can
              be created.
            </Alert>
          )}

          <TextInput
            label="Program name"
            placeholder="e.g. GLP-1 Weight Loss — Semaglutide"
            value={programName}
            maxLength={150}
            required
            disabled={creating}
            onChange={(event) => setProgramName(event.currentTarget.value)}
          />
          <Select
            label="Category"
            placeholder={
              !categoriesLoaded ? "Loading categories..." : "Select a category"
            }
            data={categories.map((category) => ({
              value: category.uid,
              label: `${category.name} (${category.code})`,
            }))}
            value={categoryUid}
            searchable
            required
            disabled={!categoriesLoaded || categories.length === 0 || creating}
            onChange={setCategoryUid}
          />

          {createError && (
            <Alert color="red" title="Unable to create program">
              {createError}
            </Alert>
          )}

          <Group justify="flex-end">
            <button
              type="button"
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              disabled={creating}
              onClick={() => setCreateModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-md bg-[#0f172a] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                creating ||
                !categoriesLoaded ||
                categories.length === 0 ||
                !programName.trim() ||
                !categoryUid
              }
              onClick={handleCreateProgram}
            >
              {creating && <Loader size="xs" color="white" />}
              Create draft
            </button>
          </Group>
        </div>
      </Modal>

      {/* Main bordered table container */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Compact filter bar integrated cleanly above the table */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-[240px]">
              <IconSearch
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search programs"
                placeholder="Search programs or categories"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-3 text-[12px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter programs by status"
              value={statusFilter ?? "ALL"}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="ALL">Status: All</option>
              <option value="ACTIVE">Status: Published</option>
              <option value="DRAFT">Status: Draft</option>
              <option value="INACTIVE">Status: Inactive</option>
              <option value="ARCHIVED">Status: Archived</option>
            </select>
          </div>

          <span className="text-[11px] text-slate-400">Platform catalogue</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5 font-medium">Program</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Courses</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Active clinics
                </th>
                <th className="px-4 py-2.5 font-medium">
                  Intake &middot; check-in
                </th>
                <th className="px-4 py-2.5 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center">
                    <div className="inline-flex items-center gap-2 text-slate-500">
                      <Loader size="sm" />
                      <span>Loading programs...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-red-600"
                  >
                    Programs could not be loaded.
                  </td>
                </tr>
              ) : programs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    {search.trim() || statusFilter !== "ALL"
                      ? "No programs match these filters."
                      : "No programs in the catalogue yet."}
                  </td>
                </tr>
              ) : (
                programs.map((program) => {
                  const versionLabel =
                    program.latestVersion === null
                      ? null
                      : `v${program.latestVersion}${
                          program.latestVersionStatus
                            ? ` · ${formatVersionStatus(program.latestVersionStatus)}`
                            : ""
                        }`;

                  return (
                    <tr
                      key={program.uid}
                      className="transition-colors hover:bg-slate-50/80"
                      title={`Program UID: ${program.uid}\nCategory code: ${program.categoryCode}\nCreated: ${new Date(program.createdAt).toLocaleString()}`}
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        <div>{program.name}</div>
                        <div className="mt-0.5 font-mono text-[10px] font-normal text-slate-400">
                          ID {program.id} · {program.uid}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${getCategoryPillClass(
                            program.category,
                          )}`}
                        >
                          {program.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {program.coursesLabel ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {program.activeCenters.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {program.intakeCheckInLabel ?? versionLabel ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            statusPillClasses[program.status]
                          }`}
                        >
                          {statusLabels[program.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
