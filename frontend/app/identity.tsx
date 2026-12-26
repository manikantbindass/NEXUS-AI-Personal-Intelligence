"use client";

import { useEffect, useState } from "react";
import { request } from "./api";
import { Link2, Smartphone, ArrowUpRight, KeyRound } from "lucide-react";

type Connections = { enabled: string[]; linked?: string[] };
const labels: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  facebook: "Meta (Facebook)",
  linkedin: "LinkedIn",
  sms: "Phone number via SMS",
  telegram: "Phone number via Telegram",
};

export default function Identities({ settings = false }: { settings?: boolean }) {
  const [links, setLinks] = useState<Connections>();
  const [status, setStatus] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let ignore = false;
    request<Connections>(settings ? "/auth/identity/links" : "/auth/identity")
      .then((data) => {
        if (!ignore) setLinks(data);
      })
      .catch(() => {
        if (!ignore) setStatus("Could not check connected sign-in methods.");
      });
    return () => {
      ignore = true;
    };
  }, [settings]);
  const act = async (provider: string) => {
    const unlink = settings && links?.linked?.includes(provider);
    if (unlink && !window.confirm("Remove this sign-in method and sign out your other sessions?"))
      return;
    setBusy(true);
    setStatus("");
    try {
      const result = await request<{ url: string }>(
        "/auth/identity/" + (settings ? (unlink ? "unlink" : "link") : "start"),
        "POST",
        { provider, ...(settings ? { password } : {}) },
      );
      if (unlink) {
        setLinks(await request<Connections>("/auth/identity/links"));
        setStatus("Sign-in method removed.");
      } else {
        const url = new URL(result.url);
        const expected =
          provider === "telegram"
            ? url.origin === "https://oauth.telegram.org" && url.pathname === "/auth"
            : url.hostname.endsWith(".auth0.com") && url.pathname === "/authorize";
        if (!expected || url.protocol !== "https:" || url.port || url.username || url.password)
          throw Error("Unexpected provider.");
        window.location.assign(url.href);
      }
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setPassword("");
      setBusy(false);
    }
  };
  const methods = Object.keys(labels).filter(
    (k) => links?.enabled.includes(k) || links?.linked?.includes(k),
  );
  return (
    <section
      className={settings ? "panel p-5 mt-5" : "mt-5"}
      aria-label="Connected sign-in methods"
    >
      {settings && (
        <h3 className="flex items-center gap-2">
          <KeyRound size={18} />
          Sign-in methods
        </h3>
      )}
      {settings && methods.length > 0 && (
        <label className="block my-3">
          Confirm your password to change a sign-in method
          <input
            type="password"
            autoComplete="current-password"
            className="block border rounded p-2 w-full"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
      )}
      {methods.length > 0 && (
        <div className="grid gap-2">
          {methods.map((k) => (
            <button
              type="button"
              className="outline flex justify-between items-center gap-2"
              key={k}
              disabled={busy || (settings && !password)}
              onClick={() => act(k)}
            >
              {k === "sms" || k === "telegram" ? <Smartphone size={16} /> : <Link2 size={16} />}
              {settings ? (links?.linked?.includes(k) ? "Unlink " : "Link ") : "Continue with "}
              {labels[k]} <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      )}
      {methods.includes("telegram") && (
        <p className="muted text-sm mt-2">
          Telegram will ask to share your verified phone number. NEXUS saves only a fingerprint tied
          to that number and Telegram account.
        </p>
      )}
      {settings && (
        <p className="muted text-sm mt-2">
          Email and password are available.{" "}
          {methods.length
            ? "Link only accounts you control. Login grants no mailbox or repository permissions."
            : "Google, GitHub, Meta, LinkedIn and phone login need operator configuration."}
        </p>
      )}
      {status && (
        <p role="status" className="muted text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
