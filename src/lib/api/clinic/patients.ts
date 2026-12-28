import { api } from "../client";
import type {
  PaginatedPatientsResponse,
  PatientsQueryParams,
  CreatePatientPayload,
  CreatePatientResponse,
  PatientOption,
  SendMagicLinkPayload,
  SendMagicLinkResponse,
} from "../../../components/clinic/clinic-patients/types";

export async function fetchPatients(
  params: PatientsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedPatientsResponse> {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  if (params.search.trim()) qs.set("search", params.search.trim());
  if (params.status) qs.set("status", params.status);
  if (params.gender) qs.set("gender", params.gender);
  if (params.state) qs.set("state", params.state);

  const res = await api.get<PaginatedPatientsResponse>(
    `/clinic/patients?${qs.toString()}`,
    { signal },
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load patients.");
  }

  return res.data;
}

export async function fetchPatientOptions(
  search = "",
  signal?: AbortSignal,
): Promise<PatientOption[]> {
  // todo: Implement GET /clinic/patients/options with tenant-scoped results.
  const qs = new URLSearchParams({ limit: "50" });
  if (search.trim()) qs.set("search", search.trim());

  const res = await api.get<{ data: PatientOption[] }>(
    `/clinic/patients/options?${qs.toString()}`,
    { signal },
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load patients.");
  }

  return res.data.data;
}

export async function sendPatientMagicLink(
  payload: SendMagicLinkPayload,
): Promise<SendMagicLinkResponse> {
  // todo: Implement an authorized, expiring, one-time magic-link endpoint.
  const res = await api.post<SendMagicLinkResponse>(
    `/clinic/patients/${encodeURIComponent(payload.patientId)}/magic-link`,
    payload,
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to send magic link.");
  }

  return res.data;
}

export async function createPatient(
  payload: CreatePatientPayload,
): Promise<CreatePatientResponse> {
  const res = await api.post<CreatePatientResponse>(
    "/clinic/patients",
    payload,
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to add patient.");
  }

  return res.data;
}
