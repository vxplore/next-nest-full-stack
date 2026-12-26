import { api } from "./client";

export type TempFileUploadResponse = {
  uid: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  status: string;
  storageProvider: "LOCAL" | "S3";
  expiresAt: string | null;
  ownershipToken: string;
};

export type FileDownloadUrlResponse = {
  uid: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  url: string;
};

export type OrganizationFileItem = {
  uid: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  storage_provider: "LOCAL" | "S3";
  status: string;
  created_at: string;
  updated_at: string;
};

export type GlobalFileUploadResponse = {
  uid: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  folder: "pdf" | "images" | "documents";
  storageKey: string;
  status: string;
  storageProvider: "LOCAL" | "S3";
  ownershipToken: string;
};

export async function uploadGlobalFile(
  file: File,
  idempotencyKey?: string,
): Promise<GlobalFileUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  if (idempotencyKey) {
    formData.append("idempotencyKey", idempotencyKey);
  }

  const response = await fetch("/api/files/upload", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  const payload = (await response.json()) as {
    success: boolean;
    message?: string;
    data?: GlobalFileUploadResponse;
  };
  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || "Unable to upload file.");
  }
  return payload.data;
}

export async function uploadTemporaryFile(
  file: File,
  idempotencyKey?: string,
): Promise<TempFileUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  if (idempotencyKey) {
    formData.append("idempotencyKey", idempotencyKey);
  }

  const response = await fetch("/api/files/temp", {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  const payload = (await response.json()) as {
    success: boolean;
    message?: string;
    data?: TempFileUploadResponse;
  };
  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || "Unable to upload file.");
  }
  return payload.data;
}

export async function deleteTemporaryFile(
  uid: string,
  ownershipToken?: string,
): Promise<{ uid: string; deleted: boolean }> {
  const response = await api.delete<{ uid: string; deleted: boolean }>(
    `/files/temp/${encodeURIComponent(uid)}`,
    ownershipToken
      ? { headers: { "x-upload-token": ownershipToken } }
      : undefined,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to delete temporary file.");
  }
  return response.data;
}

export async function getFileDownloadUrl(
  uid: string,
  ownershipToken?: string,
): Promise<FileDownloadUrlResponse> {
  const response = await api.get<FileDownloadUrlResponse>(
    `/files/${encodeURIComponent(uid)}/download-url`,
    ownershipToken
      ? { headers: { "x-upload-token": ownershipToken } }
      : undefined,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to generate download URL.");
  }
  return response.data;
}

export async function listOrganizationFiles(
  organizationUid: string,
): Promise<{ items: OrganizationFileItem[] }> {
  const response = await api.get<{ items: OrganizationFileItem[] }>(
    `/files/organization/${encodeURIComponent(organizationUid)}`,
  );
  if (!response.success || !response.data) {
    throw new Error(response.message || "Unable to load organization files.");
  }
  return response.data;
}
