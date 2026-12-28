"use client";

import { useEffect, useState } from "react";
import { IconPlus, IconSend, IconUpload } from "@tabler/icons-react";
import PatientsTable from "../../../../components/clinic/clinic-patients/patients-table";
import PatientsToolbar from "../../../../components/clinic/clinic-patients/patients-toolbar";
import type {
  PaginatedPatientsResponse,
  PatientSortBy,
  PatientStatus,
} from "../../../../components/clinic/clinic-patients/types";
import { fetchPatients } from "../../../../lib/api/clinic/patients";
import SendMagicLinkModal from "@/components/clinic/clinic-patients/send-magic-link-modal";
import AddPatientModal from "@/components/clinic/clinic-patients/add-patient-modal";

const EMPTY_RESPONSE: PaginatedPatientsResponse = {
  data: [],
  meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
  facets: { genders: [], states: [] },
};

export default function ClinicPatientsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<PatientStatus | "">("");
  const [gender, setGender] = useState("");
  const [state, setState] = useState("");
  const [sortBy, setSortBy] = useState<PatientSortBy>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [magicLinkOpen, setMagicLinkOpen] = useState(false);
  const [addPatientOpen, setAddPatientOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [payload, setPayload] =
    useState<PaginatedPatientsResponse>(EMPTY_RESPONSE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setIsLoading(true);
      setError("");
    });

    fetchPatients(
      {
        page,
        limit,
        search: debouncedSearch,
        status,
        gender,
        state,
        sortBy,
        sortOrder,
      },
      controller.signal,
    )
      .then((res) => {
        setPayload(res);
        if (res.meta.page !== page) setPage(res.meta.page);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load patients.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [
    page,
    limit,
    debouncedSearch,
    status,
    gender,
    state,
    sortBy,
    sortOrder,
    reloadToken,
  ]);

  const hasFilters =
    searchInput !== "" || status !== "" || gender !== "" || state !== "";

  return (
    <section className="space-y-4 p-4 sm:space-y-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Patients</h2>
          <p className="text-xs text-muted">
            Patient records for this clinic. Click a patient to open their
            record.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            disabled
            title="Bulk import is not available yet"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-copy hover:bg-panel"
          >
            <IconUpload className="size-4" stroke={1.75} />
            Bulk import
          </button>
          <button
            type="button"
            disabled
            title="Magic-link delivery is not available yet"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-copy hover:bg-panel"
            onClick={() => setMagicLinkOpen(true)}
          >
            <IconSend className="size-4" stroke={1.75} />
            Send magic link
          </button>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-semibold text-white hover:opacity-90"
            onClick={() => setAddPatientOpen(true)}
          >
            <IconPlus className="size-4" stroke={1.75} />
            Add patient
          </button>
        </div>
      </div>

      <PatientsToolbar
        search={searchInput}
        status={status}
        gender={gender}
        state={state}
        sortBy={sortBy}
        sortOrder={sortOrder}
        genders={payload.facets.genders}
        states={payload.facets.states}
        onSearchChange={setSearchInput}
        onStatusChange={(next) => {
          setPage(1);
          setStatus(next);
        }}
        onGenderChange={(next) => {
          setPage(1);
          setGender(next);
        }}
        onStateChange={(next) => {
          setPage(1);
          setState(next);
        }}
        onSortByChange={(next) => {
          setPage(1);
          setSortBy(next);
        }}
        onSortOrderChange={(next) => {
          setPage(1);
          setSortOrder(next);
        }}
        hasFilters={hasFilters}
        onClearFilters={() => {
          setPage(1);
          setSearchInput("");
          setDebouncedSearch("");
          setStatus("");
          setGender("");
          setState("");
        }}
      />

      {error && (
        <div
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger"
        >
          {error}
        </div>
      )}

      {/* todo: Connect patient rows to a detail page once the route and API exist. */}
      <PatientsTable
        rows={payload.data}
        isLoading={isLoading}
        page={payload.meta.page}
        limit={payload.meta.limit}
        total={payload.meta.total}
        totalPages={payload.meta.totalPages}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setPage(1);
          setLimit(nextLimit);
        }}
      />

      <SendMagicLinkModal
        open={magicLinkOpen}
        onClose={() => setMagicLinkOpen(false)}
        onSent={(msg) => setToast(msg)}
      />

      <AddPatientModal
        open={addPatientOpen}
        onClose={() => setAddPatientOpen(false)}
        onCreated={(msg) => {
          setToast(msg);
          setPage(1);
          setReloadToken((n) => n + 1);
        }}
      />
    </section>
  );
}
