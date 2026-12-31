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
  const res = await fetchPatients(
    {
      page: 1,
      limit: 50,
      search,
      status: "",
      gender: "",
      state: "",
      sortBy: "name",
      sortOrder: "asc",
    },
    signal,
  );

  return res.data.map((p) => ({
    id: p.id,
    name: p.name,
    phone: p.phone,
    email: p.email,
  }));
}

export async function sendPatientMagicLink(
  payload: SendMagicLinkPayload,
): Promise<SendMagicLinkResponse> {
  const res = await api.post<SendMagicLinkResponse>(
    "/clinic/patients/magic-link",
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
