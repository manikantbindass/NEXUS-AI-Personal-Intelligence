import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API, hosted } from "./api";
import Dashboard from "./dashboard";
import { upstream } from "./server-api";

export default async function Home() {
  const token = (await cookies()).get("nexus_session")?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  const remote = hosted && process.env.NEXUS_API_HOST ? upstream() : null;
  const origin = remote ? remote.base + "/v1" : process.env.INTERNAL_API_URL || API;
  if (hosted && !remote && origin !== "http://api:8015/v1") throw Error("Invalid internal API configuration");
  const signal = AbortSignal.timeout(remote ? 25000 : 8000);
  const readProfile = () =>
    fetch(origin + "/profile", {
      headers: { Cookie: "nexus_session=" + token, ...(remote ? {"X-Nexus-Gateway":remote.gateway} : {}) },
      cache: "no-store",
      signal,
      redirect: "error",
    }).catch(() => null);
  let response = await readProfile();
  // One retry for a transient read failure under the same time budget.
  // Never retry a rejected session, rate limit or mutation.
  if (!signal.aborted && (!response || [502, 503, 504].includes(response.status))) {
    await response?.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (!signal.aborted) response = await readProfile();
  }
  if (response?.status === 402) redirect("/membership");
  if (response?.status === 401) redirect("/login");
  if (!response?.ok)
    return (
      <div className="panel my-12 p-8" role="alert">
        <h1>Workspace unavailable</h1>
        <p>
          {response?.status === 429
            ? "Too many requests. Wait one minute before retrying."
            : "The workspace could not load. Please retry shortly."}
        </p>
        <form method="get" action="/">
          <button className="primary mt-4">Try again</button>
        </form>
      </div>
    );
  return <Dashboard initial={await response.json()} />;
}
