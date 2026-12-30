export type Profile = {
  id: string;
  role: "owner" | "viewer";
  access_expires_at: string | null;
  email: string;
  display_name: string;
  timezone: string;
  expires_at: string;
  absolute_expiry: string;
};

export const hosted = process.env.NEXT_PUBLIC_NEXUS_HOSTED === "1";
export const API = hosted ? "/v1" : "http://127.0.0.1:8015/v1";

export async function uploadKnowledge(file: File, params: URLSearchParams) {
  if (hosted && file.size > 4 * 1024 * 1024) throw new Error("Choose a file up to 4 MiB on this host.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Choose a file up to 5 MiB.");
  const response = await fetch(API + "/knowledge/documents?" + params, {
    method: "POST", credentials: "include", body: file,
    headers: {"X-Nexus-Request": "1", "X-Filename": encodeURIComponent(file.name), "Content-Type": "application/octet-stream"},
    signal: AbortSignal.timeout(30000)
  });
  if (response.status === 401) window.location.replace("/login");
  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    throw new Error(error?.detail || "Upload failed. Please try again.");
  }
  window.dispatchEvent(new Event("nexus:tick"));
}

export async function request<T = void>(path: string, method = "GET", body?: object): Promise<T> {
  // A zero-byte POST can lose Content-Length at the hosting proxy. Send
  // empty JSON so sign-out and maintenance pass the API's size guard.
  if (method === "POST" && body === undefined) body = {};
  const response = await fetch(API + path, {
    credentials: "include",
    cache: "no-store",
    method,
    headers: { "X-Nexus-Request": "1", ...(body && { "Content-Type": "application/json" }),
      ...(method==="DELETE" && hosted ? {"X-Nexus-Delete":path.split("/").at(-1) || ""} : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(path.startsWith("/github/") || path.startsWith("/google/") || path.startsWith("/rbi/check/") || path === "/career/discover" || path === "/maintenance/tick" ? 150000 : hosted ? 30000 : 15000),
  }).catch(() => { throw new Error(hosted ? "Service unavailable. Check your connection and try again." : "Cannot reach the local API. Check port 8015 and try again."); });
  if (response.status === 402 && !path.startsWith("/billing")) window.location.replace("/membership");
  if (response.status === 401 && path !== "/auth/login") window.location.replace("/login");
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.detail || "Request failed. Please try again.");
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
