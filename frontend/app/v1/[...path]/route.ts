import { NextRequest } from "next/server";
import { upstream } from "../../server-api";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

async function relay(request: NextRequest) {
  const domain = process.env.NEXUS_DOMAIN;
  if (!domain || request.headers.get("host") !== domain) return new Response(null, { status: 404 });
  const { pathname, search } = request.nextUrl;
  if (!/^\/v1\/[a-zA-Z0-9_/-]+$/.test(pathname)) return new Response(null, { status: 404 });
  const read = request.method === "GET" || request.method === "HEAD";
  const origin = request.headers.get("origin");
  if ((!read || origin) && origin !== "https://" + domain)
    return Response.json({ detail: "Origin not allowed." }, { status: 403 });
  try {
    const { base, gateway } = upstream();
    const headers = new Headers({ "X-Nexus-Gateway": gateway });
    for (const name of [
      "content-type",
      "cookie",
      "origin",
      "x-nexus-request",
      "x-nexus-delete",
      "x-query",
      "x-filename",
    ]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const client =
      request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-real-ip");
    if (client) headers.set("x-real-ip", client.split(",")[0].trim());
    const body = read ? undefined : await request.arrayBuffer();
    if (body && body.byteLength > 4194304)
      return Response.json({ detail: "Choose a file up to 4 MiB." }, { status: 413 });
    const result = await fetch(base + pathname + search, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(150000),
    });
    const out = new Headers({
      "cache-control": "private, no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    });
    for (const name of ["content-type", "retry-after", "content-disposition"]) {
      const v = result.headers.get(name);
      if (v) out.set(name, v);
    }
    const location = result.headers.get("location");
    if (location) {
      if (new URL(location, "https://" + domain).origin !== "https://" + domain)
        throw new Error("Unexpected redirect");
      out.set("location", location);
    }
    for (const cookie of result.headers.getSetCookie()) out.append("set-cookie", cookie);
    return new Response(result.status === 204 ? null : result.body, {
      status: result.status,
      headers: out,
    });
  } catch {
    return Response.json({ detail: "Service unavailable. Try again shortly." }, { status: 503 });
  }
}
export { relay as GET, relay as POST, relay as PUT, relay as PATCH, relay as DELETE };
