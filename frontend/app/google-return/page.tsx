"use client";

import { useEffect } from "react";

// A same-site navigation after Google's redirect preserves the Strict login cookie.
// The callback has already consumed the OAuth code and state on the API server.
export default function GoogleReturn() {
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    const status = result === "denied" || result === "failed" ? "?google=" + result : "";
    window.location.replace("/" + status + "#settings");
  }, []);

  return <main className="panel my-12 p-8" role="status">Returning to Google settings…</main>;
}
