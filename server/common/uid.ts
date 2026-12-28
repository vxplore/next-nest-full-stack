import { nanoid } from "nanoid";

export function createUid(): string {
  return nanoid(8);
}

export function isUidCollision(error: unknown): boolean {
  if (
    !error ||
    typeof error !== "object" ||
    !("code" in error) ||
    error.code !== "P2002"
  )
    return false;
  const meta =
    "meta" in error && error.meta && typeof error.meta === "object"
      ? (error.meta as Record<string, unknown>)
      : {};
  const adapter = meta.driverAdapterError as
    | { cause?: { constraint?: { fields?: unknown; index?: unknown } } }
    | undefined;
  const constraint = adapter?.cause?.constraint;
  const target = meta.target ?? constraint?.fields ?? constraint?.index;
  if (Array.isArray(target)) return target.length === 1 && target[0] === "uid";
  return (
    typeof target === "string" &&
    (target === "uid" ||
      /^(admin|admin_session|platform_admin_login_attempt|country|state|pharmacy|pharmacy_location|pharmacy_service_area|program|program_version|center_program|program_category)_uid_key$/.test(
        target,
      ))
  );
}

export async function withUidRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= 2 || !isUidCollision(error)) throw error;
    }
  }
}
