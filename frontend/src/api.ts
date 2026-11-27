export const apiOrigin = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");
export type Identity = {
  id: string;
  email: string;
  role: "super_admin" | "tenant_admin" | "tenant_user";
  tenantName: string | null;
  planName: string | null;
  features: string[];
};
export type Project = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};
export type Plan = {
  id: string;
  name: string;
  features: { key: string; label: string; enabled: boolean }[];
};
export type Tenant = {
  id: string;
  name: string;
  slug: string;
  planId: string;
  createdAt: string | null;
};
export type WorkspaceReport = {
  totals: Partial<
    Record<
      "projects" | "notes" | "members" | "milestones" | "bookmarks",
      number
    >
  >;
  tasks: { total: number; completed: number } | null;
  activity:
    { id: string; module: string; action: string; createdAt: string }[] | null;
};
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export async function request<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(apiOrigin + "/api/v1" + path, {
    method,
    signal,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      data.error?.code ?? "REQUEST_FAILED",
      data.error?.message ?? "Request failed.",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export function message(error: unknown) {
  return error instanceof Error ? error.message : "Request failed.";
}
