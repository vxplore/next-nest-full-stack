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
    `onboarding/${applicationUid}/documents/${sanitizeStorageFilename(filename)}`,
  );
}

export function buildOrganizationDocumentKey(
  organizationUid: string,
  filename: string,
): string {
  return normalizeStorageKey(
    `organizations/${organizationUid}/documents/${sanitizeStorageFilename(filename)}`,
  );
}

export function buildOrganizationImageKey(
  organizationUid: string,
  filename: string,
): string {
  return normalizeStorageKey(
    `organizations/${organizationUid}/images/${sanitizeStorageFilename(filename)}`,
  );
}
