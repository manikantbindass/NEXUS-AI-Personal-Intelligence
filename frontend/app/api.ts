export type Profile = {
  id: string;
  email: string;
  display_name: string;
  timezone: string;
  expires_at: string;
  absolute_expiry: string;
};

export const API = "http://127.0.0.1:8015/v1";

export async function request<T = void>(path: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(API + path, {
    credentials: "include",
    cache: "no-store",
    method,
    headers: { "X-Nexus-Request": "1", ...(body && { "Content-Type": "application/json" }) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(path.startsWith("/google/") || path.startsWith("/rbi/check/") || path === "/career/discover" ? 120000 : 15000),
  }).catch(() => { throw new Error("Cannot reach the local API. Check port 8015 and try again."); });
  if (response.status === 401 && path !== "/auth/login") window.location.replace("/login");
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.detail || "Request failed. Please try again.");
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
