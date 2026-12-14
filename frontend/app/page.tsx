import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API } from "./api";
import Dashboard from "./dashboard";

export default async function Home() {
  const token = (await cookies()).get("nexus_session")?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  const origin = process.env.INTERNAL_API_URL || API;
  const response = await fetch(origin + "/profile", {
    headers: { Cookie: "nexus_session=" + token },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  }).catch(() => null);
  if (response?.status === 401) redirect("/login");
  if (!response?.ok) return <div className="panel my-12 p-8" role="alert">
    <h1>Workspace unavailable</h1>
    <p>Check the local API and database, then refresh this page.</p>
  </div>;
  return <Dashboard initial={await response.json()}/>;
}
