export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly response: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let clinicRefreshInFlight: Promise<Response> | undefined;
let adminRefreshInFlight: Promise<Response> | undefined;
let adminRefreshVersion = 0;

function isProtectedClinicRequest(path: string): boolean {
  return /^\/clinic\/(?!onboarding(?:\/|$))/.test(path);
}

function refreshClinicAccess(): Promise<Response> {
  if (!clinicRefreshInFlight) {
    clinicRefreshInFlight = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
    }).finally(() => {
      clinicRefreshInFlight = undefined;
    });
  }
  return clinicRefreshInFlight;
}

function refreshAdminAccess(): Promise<Response> {
  if (!adminRefreshInFlight) {
    adminRefreshInFlight = fetch("/api/admin/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
    })
      .then((response) => {
        if (response.ok) adminRefreshVersion += 1;
        return response;
      })
      .finally(() => {
        adminRefreshInFlight = undefined;
      });
  }
  return adminRefreshInFlight;
}

export async function renewAdminSession(): Promise<boolean> {
  const response = await refreshAdminAccess();
  return response.ok;
}

function redirectToClinicLogin(): void {
  if (
    typeof window !== "undefined" &&
    window.location.pathname !== "/clinic/login"
  ) {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/clinic/login?next=${encodeURIComponent(next)}`);
  }
}

function isProtectedAdminRequest(path: string): boolean {
  return (
    path.startsWith("/admin/") &&
    ![
      "/admin/auth/login",
      "/admin/auth/logout",
      "/admin/auth/refresh",
    ].includes(path)
  );
}

function redirectToAdminLogin(): void {
  if (
    typeof window !== "undefined" &&
    window.location.pathname !== "/super-admin/login"
  ) {
    window.location.assign("/super-admin/login");
  }
}

async function fetchWithSessionRefresh(
  path: string,
  options: RequestInit,
): Promise<Response> {
  const url = `/api${path}`;
  const adminRequestVersion = adminRefreshVersion;
  const response = await fetch(url, {
    ...options,
    credentials: options.credentials ?? "same-origin",
  });
  if (response.status !== 401) {
    return response;
  }

  if (isProtectedAdminRequest(path)) {
    if (adminRequestVersion !== adminRefreshVersion) {
      return fetch(url, {
        ...options,
        credentials: options.credentials ?? "same-origin",
      });
    }

    let refreshed: Response;
    try {
      refreshed = await refreshAdminAccess();
    } catch (error) {
      redirectToAdminLogin();
      throw error;
    }
    if (refreshed.ok) {
      return fetch(url, {
        ...options,
        credentials: options.credentials ?? "same-origin",
      });
    }

    redirectToAdminLogin();
    return response;
  }

  if (!isProtectedClinicRequest(path)) return response;

  let refreshed: Response;
  try {
    refreshed = await refreshClinicAccess();
  } catch (error) {
    redirectToClinicLogin();
    throw error;
  }
  if (refreshed.ok) {
    return fetch(url, {
      ...options,
      credentials: options.credentials ?? "same-origin",
    });
  }

  redirectToClinicLogin();
  return response;
}

function errorMessage(body: unknown, status: number): string {
  if (typeof body !== "object" || body === null || !("message" in body)) {
    return `Request failed (${status})`;
  }
  const message = body.message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) {
    const messages = message.filter(
      (item): item is string => typeof item === "string",
    );
    if (messages.length > 0) return messages.join(". ");
  }
  return `Request failed (${status})`;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetchWithSessionRefresh(path, {
    ...options,
    headers,
  });
  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = errorMessage(body, response.status);
    throw new ApiError(message, response.status, body);
  }

  return body as ApiResponse<T>;
}

export const api = {
  get: <T>(path: string, options?: RequestInit) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, data?: unknown, options?: RequestInit) =>
    request<T>(path, {
      ...options,
      method: "POST",
      body: data === undefined ? undefined : JSON.stringify(data),
    }),
  patch: <T>(path: string, data: unknown, options?: RequestInit) =>
    request<T>(path, {
      ...options,
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: <T>(path: string, options?: RequestInit) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
