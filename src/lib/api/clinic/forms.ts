import { api } from "../client";

export type FormsTab =
  "patient_intakes" | "clinical_intakes" | "consents" | "submissions";
export type FormCategory = "PATIENT_INTAKE" | "CLINICAL_INTAKE" | "CONSENT";

export function formCategoryFromTab(tab: FormsTab): FormCategory {
  return tab === "clinical_intakes"
    ? "CLINICAL_INTAKE"
    : tab === "consents"
      ? "CONSENT"
      : "PATIENT_INTAKE";
}
export type FormsLibraryRow = {
  id: string;
  category: FormCategory;
  title: string;
  name: string;
  locales: string[];
  usedBy: string;
  questionsCount: number;
  version: string;
  lastEditedDate: string;
  lastEdited: string;
  author: string | null;
  status: "Published" | "In review" | "Draft";
};
export type FormsLibraryResponse = {
  data: FormsLibraryRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
  counts: {
    patientIntakes: number;
    clinicalIntakes: number;
    consents: number;
    submissions: number;
  };
};

export async function fetchForms(params: {
  tab: FormsTab;
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}): Promise<FormsLibraryResponse> {
  const query = new URLSearchParams({
    tab: params.tab,
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status && params.status !== "Any") {
    query.set("status", params.status);
  }
  const response = await api.get<FormsLibraryResponse>(
    `/clinic/forms?${query.toString()}`,
    { signal: params.signal },
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Failed to load forms.");
  }
  return response.data;
}

export async function deleteForm(formId: string): Promise<void> {
  const response = await api.delete<{ id: string }>(
    `/clinic/forms/${encodeURIComponent(formId)}`,
  );
  if (!response.success) {
    throw new Error(response.message || "Failed to delete form.");
  }
}

export async function createFormShell(
  title: string,
  category: FormCategory,
): Promise<{ id: string }> {
  const response = await api.post<{ id: string }>("/clinic/forms", {
    title,
    category,
  });
  if (!response.success || !response.data?.id) {
    throw new Error(response.message || "Failed to create form.");
  }
  return response.data;
}
