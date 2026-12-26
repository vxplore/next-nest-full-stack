import {
  FormBuilderDocument,
  FormVersionHistoryItem,
} from "@/components/clinic/clinic-form-builder/types";
import { api } from "../client";

function apiErrorMessage(
  message: string | undefined,
  fallback: string,
): string {
  return message || fallback;
}

export async function fetchFormBuilder(
  formId: string,
  signal?: AbortSignal,
): Promise<FormBuilderDocument> {
  const res = await api.get<FormBuilderDocument>(
    `/clinic/forms/${encodeURIComponent(formId)}/builder`,
    { signal },
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load form builder.");
  }

  return res.data;
}

export async function fetchFormVersionHistory(
  formId: string,
): Promise<FormVersionHistoryItem[]> {
  const res = await api.get<FormVersionHistoryItem[]>(
    `/clinic/forms/${encodeURIComponent(formId)}/versions`,
  );
  if (!res.success || !res.data) {
    throw new Error(
      apiErrorMessage(res.message, "Failed to load form version history."),
    );
  }
  return res.data;
}

export async function fetchFormVersion(
  formId: string,
  versionId: string,
): Promise<FormBuilderDocument> {
  const res = await api.get<FormBuilderDocument>(
    `/clinic/forms/${encodeURIComponent(formId)}/versions/${encodeURIComponent(versionId)}`,
  );
  if (!res.success || !res.data) {
    throw new Error(
      apiErrorMessage(res.message, "Failed to load this form version."),
    );
  }
  return res.data;
}

export async function restoreFormVersion(
  formId: string,
  versionId: string,
): Promise<FormBuilderDocument> {
  const res = await api.post<FormBuilderDocument>(
    `/clinic/forms/${encodeURIComponent(formId)}/versions/${encodeURIComponent(versionId)}/restore`,
  );
  if (!res.success || !res.data) {
    throw new Error(
      apiErrorMessage(res.message, "Failed to restore this form version."),
    );
  }
  return res.data;
}

export async function deleteFormVersion(
  formId: string,
  versionId: string,
): Promise<void> {
  const res = await api.delete<{ id: string }>(
    `/clinic/forms/${encodeURIComponent(formId)}/versions/${encodeURIComponent(versionId)}`,
  );
  if (!res.success) {
    throw new Error(
      apiErrorMessage(res.message, "Failed to delete this form version."),
    );
  }
}

export async function createFormDraft(
  title: string,
  category: "PATIENT_INTAKE" | "CLINICAL_INTAKE" | "CONSENT",
  document: FormBuilderDocument,
): Promise<FormBuilderDocument> {
  const res = await api.post<FormBuilderDocument>("/clinic/forms/draft", {
    title,
    category,
    document,
  });

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to save form draft.");
  }

  return res.data;
}

export async function saveFormDraft(
  formId: string,
  document: FormBuilderDocument,
): Promise<FormBuilderDocument> {
  const res = await api.put<FormBuilderDocument>(
    `/clinic/forms/${encodeURIComponent(formId)}/draft`,
    document,
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to save form draft.");
  }

  return res.data;
}

export async function createAndPublishForm(
  title: string,
  category: "PATIENT_INTAKE" | "CLINICAL_INTAKE" | "CONSENT",
  document: FormBuilderDocument,
): Promise<FormBuilderDocument> {
  const res = await api.post<FormBuilderDocument>(
    "/clinic/forms/draft/publish",
    {
      title,
      category,
      document,
    },
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to publish form.");
  }
  return res.data;
}

export async function publishFormVersion(
  formId: string,
  document: FormBuilderDocument,
): Promise<FormBuilderDocument> {
  const res = await api.post<FormBuilderDocument>(
    `/clinic/forms/${encodeURIComponent(formId)}/publish`,
    document,
  );

  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to publish form.");
  }

  return res.data;
}
