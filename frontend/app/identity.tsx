"use client";

import { useEffect, useState } from "react";
import { request } from "./api";
import { Smartphone, ArrowUpRight, KeyRound } from "lucide-react";
import { FaFacebook, FaGithub, FaLinkedin, FaTelegram } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";

type Connections = {
  enabled: string[];
  linked?: string[];
  signed_in?: boolean;
  membership_required?: boolean;
};
const providers = {
  google: { label: "Google", icon: FcGoogle },
  github: { label: "GitHub", icon: FaGithub },
  facebook: { label: "Meta (Facebook)", icon: FaFacebook },
  linkedin: { label: "LinkedIn", icon: FaLinkedin },
  sms: { label: "Phone number via SMS", icon: Smartphone },
  telegram: { label: "Phone number via Telegram", icon: FaTelegram },
};

export default function Identities({
  settings = false, remember = false,
}: { settings?: boolean; remember?: boolean }) {
  const [links, setLinks] = useState<Connections>();
  const [status, setStatus] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let ignore = false;
    const resume = !settings && !location.hash.includes("enroll=") &&
      !new URLSearchParams(location.search).has("identity");
    request<Connections>(settings ? "/auth/identity/links" : "/auth/identity")
      .then((data) => {
        if (ignore) return;
        if (resume && (data.signed_in || data.membership_required)) {
          location.replace(data.membership_required ? "/membership" : "/");
          return;
        }
        setLinks(data);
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
        { provider, ...(settings ? { password } : { remember }) },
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
  const methods = (Object.keys(providers) as (keyof typeof providers)[]).filter(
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
      {!settings && methods.length > 0 && (
        <p className="nl-provider-divider" aria-hidden="true">or continue with</p>
      )}
      {methods.length > 0 && (
        <div className={settings ? "grid gap-2" : "nl-providers"}>
          {methods.map((k) => {
            const { label, icon: Icon } = providers[k];
            const action = links?.linked?.includes(k) ? "Unlink" : "Link";
            return (
              <button
                type="button"
                className={settings ? "outline flex justify-between items-center gap-2" : "nl-provider"}
                key={k}
                data-provider={k}
                aria-label={settings ? undefined : `Continue with ${label}`}
                disabled={busy || (settings && !password)}
                onClick={() => act(k)}
              >
                <Icon aria-hidden="true" size={settings ? 18 : 23} />
                {settings ? (
                  <>
                    {action} {label} <ArrowUpRight size={15} aria-hidden="true" />
                  </>
                ) : (
                  <span aria-hidden="true">{label}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {methods.includes("telegram") && (
        <p className={settings ? "muted text-sm mt-2" : "nl-phone-note"}>
          Telegram shares your verified phone number. NEXUS stores only a fingerprint.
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
