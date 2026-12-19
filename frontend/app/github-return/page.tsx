"use client";
import { useEffect } from "react";
export default function GitHubReturn() {
  useEffect(() => {
    const ok = new URLSearchParams(window.location.search).get("status") === "connected";
    window.location.replace((ok ? "/" : "/?github=failed") + "#developer");
  }, []);
  return (
    <main className="panel my-12 p-8" role="status">
      Returning to Developer Intelligence…
    </main>
  );
}
