import path from "path";

const UNSAFE_FILENAME_CHARS = /[^a-zA-Z0-9._-]+/g;

export function sanitizeStorageFilename(filename: string): string {
  const baseName = path.posix.basename(filename.replace(/\\/g, "/")).trim();
  const parsed = path.posix.parse(baseName);
  const safeStem = parsed.name
    .replace(UNSAFE_FILENAME_CHARS, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  const safeExt = parsed.ext.replace(/[^a-zA-Z0-9.]/g, "").slice(0, 20);
  const stem = safeStem || "file";
  return `${stem}${safeExt}`;
}

export function normalizeStorageKey(key: string): string {
  const normalized = path.posix
    .normalize(key.replace(/\\/g, "/"))
    .replace(/^\/+/, "");
  if (
    !normalized ||
    normalized === "." ||
    normalized.startsWith("..") ||
    normalized.includes("/../")
  ) {
    throw new Error(`Invalid storage key: ${key}`);
  }
  return normalized;
}

export function buildTempKey(uploadUid: string, filename: string): string {
  return normalizeStorageKey(
    `temp/${uploadUid}/${sanitizeStorageFilename(filename)}`,
  );
}

export function buildOnboardingDocumentKey(
  applicationUid: string,
  filename: string,
): string {
  return normalizeStorageKey(
    `uploads/onboarding/${applicationUid}/documents/${sanitizeStorageFilename(filename)}`,
  );
}

export function buildOrganizationFolderSegment(
  organizationUid: string,
  organizationName?: string,
): string {
  const safeName = organizationName
    ? organizationName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60)
    : "";
  return safeName ? `${safeName}-${organizationUid}` : organizationUid;
}

export function buildOrganizationDocumentKey(
  organizationUid: string,
  filename: string,
  organizationName?: string,
): string {
  const folder = buildOrganizationFolderSegment(
    organizationUid,
    organizationName,
  );
  return normalizeStorageKey(
    `uploads/organizations/${folder}/documents/${sanitizeStorageFilename(filename)}`,
  );
}

export function buildCenterAssetKey(params: {
  centralAccountUid: string;
  organizationUid: string;
  centerUid: string;
  category: string;
  filename: string;
}): string {
  const safeCategory = sanitizeStorageFilename(params.category) || "files";
  return normalizeStorageKey(
    `uploads/central_${params.centralAccountUid}/org_${params.organizationUid}/center_${params.centerUid}/${safeCategory}/${sanitizeStorageFilename(params.filename)}`,
  );
}

export function buildOrganizationImageKey(
  organizationUid: string,
  filename: string,
  organizationName?: string,
): string {
  const folder = buildOrganizationFolderSegment(
    organizationUid,
    organizationName,
  );
  return normalizeStorageKey(
    `uploads/organizations/${folder}/images/${sanitizeStorageFilename(filename)}`,
  );
}

export type GlobalUploadFolder = "pdf" | "images" | "documents";

export function resolveGlobalUploadFolder(
  mimeType: string,
): GlobalUploadFolder {
  const normalized = mimeType.trim().toLowerCase();
  if (normalized === "application/pdf") {
    return "pdf";
  }
  if (normalized.startsWith("image/")) {
    return "images";
  }
  return "documents";
}

export function buildGlobalUploadKey(
  mimeType: string,
  filename: string,
): string {
  const folder = resolveGlobalUploadFolder(mimeType);
  return normalizeStorageKey(
    `uploads/global/${folder}/${sanitizeStorageFilename(filename)}`,
  );
}
