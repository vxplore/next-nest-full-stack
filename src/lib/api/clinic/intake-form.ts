import { IntakeFormsQueryParams, PaginatedIntakeFormsResponse } from "@/components/clinic/clinic-forms/types";
import { api } from "../client";



export async function fetchIntakeForms(
  params: IntakeFormsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedIntakeFormsResponse> {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    queue: params.queue,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  if (params.search.trim()) qs.set("search", params.search.trim());
  if (params.program) qs.set("program", params.program);
  if (params.provider) qs.set("provider", params.provider);
  if (params.state) qs.set("state", params.state);

  const res = await api.get<PaginatedIntakeFormsResponse>(
    `/clinic/intake-forms?${qs.toString()}`,
    { signal },
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load intake forms.");
  }

  return res.data;
}

export async function resendIntakeFormLink(formId: string): Promise<void> {
  const res = await api.post<{ ok: boolean }>(
    `/clinic/intake-forms/${formId}/resend`,
    {},
  );

  if (!res.success) {
    throw new Error(res.message || "Failed to resend intake link.");
  }
}
