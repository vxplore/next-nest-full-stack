"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
  createProviderGroup,
  deleteProviderGroup,
  fetchProviderGroups,
  updateProviderGroup,
} from "@/lib/api/super-admin/provider-groups";
import ProviderGroupModal from "./provider-group-modal";
import type {
  ProviderGroupCounts,
  ProviderGroupRow,
  ProviderGroupStatus,
} from "./types";

const STATUS_TABS: Array<{
  id: "ALL" | "ACTIVE" | "INACTIVE";
  label: string;
}> = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Inactive" },
];

export default function ProviderGroupsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<ProviderGroupRow[]>([]);
  const [counts, setCounts] = useState<ProviderGroupCounts>({
    all: 0,
    active: 0,
    inactive: 0,
  });
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create");
  const [selectedGroup, setSelectedGroup] = useState<ProviderGroupRow | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadGroups = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchProviderGroups(
          { page, limit: 10, search, status: statusFilter },
          signal,
        );
        setRows(res.data);
        setCounts(res.counts);
        setTotalPages(res.meta.totalPages);
        setTotal(res.meta.total);
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load provider groups.",
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, search, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadGroups(controller.signal);
    return () => controller.abort();
  }, [loadGroups]);

  const handleOpenCreate = () => {
    setSelectedGroup(null);
    setModalMode("create");
    setModalOpen(true);
  };

  const handleOpenView = (group: ProviderGroupRow) => {
    router.push(`/super-admin/provider-groups/${encodeURIComponent(group.uid)}`);
  };

  const handleOpenEdit = (group: ProviderGroupRow) => {
    setSelectedGroup(group);
    setModalMode("edit");
    setModalOpen(true);
  };

  const handleDelete = async (group: ProviderGroupRow) => {
    const result = await Swal.fire({
      title: "Delete provider group?",
      text: `Are you sure you want to delete "${group.name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;

    try {
      await deleteProviderGroup(group.uid);
      await Swal.fire({
        title: "Deleted",
        text: "Provider group deleted.",
        icon: "success",
        timer: 1400,
        showConfirmButton: false,
      });
      await loadGroups();
    } catch (err) {
      await Swal.fire({
        title: "Error",
        text:
          err instanceof Error ? err.message : "Failed to delete provider group.",
        icon: "error",
      });
    }
  };

  const handleModalSubmit = async (payload: {
    name: string;
    status: ProviderGroupStatus;
  }) => {
    setSubmitting(true);
    try {
      if (modalMode === "create") {
        await createProviderGroup(payload);
      } else if (modalMode === "edit" && selectedGroup) {
        await updateProviderGroup(selectedGroup.uid, payload);
      }
      setModalOpen(false);
      await loadGroups();
    } catch (err) {
      await Swal.fire({
        title: "Error",
        text:
          err instanceof Error ? err.message : "Failed to save provider group.",
        icon: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Platform admin</p>
          <div className="mt-0.5 flex items-baseline gap-3">
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">
              Provider groups
            </h1>
            <span className="text-[12px] text-slate-500">
              {counts.all} groups
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="h-9 rounded-md bg-slate-900 px-3.5 text-[12px] font-medium text-white hover:bg-slate-800"
        >
          + Add group
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count =
                tab.id === "ALL"
                  ? counts.all
                  : tab.id === "ACTIVE"
                    ? counts.active
                    : counts.inactive;
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab.label} {count}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search groups…"
            className="h-8 w-64 rounded-md border border-slate-300 bg-white px-3 text-[12px] text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
          />
        </div>

        {error && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-[12px] text-rose-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Group</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Created</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Loading provider groups…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No provider groups found.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.uid} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          row.status === "ACTIVE"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        }`}
                      >
                        {row.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenView(row)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          className="rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
          <span>
            Showing {rows.length} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Prev
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ProviderGroupModal
        open={modalOpen}
        mode={modalMode}
        initialGroup={selectedGroup}
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
