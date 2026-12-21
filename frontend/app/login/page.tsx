"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Identities from "../identity";
import { ArrowRight, LockKeyhole, UserRoundPlus } from "lucide-react";
import { request, hosted } from "../api";

const subscribe = () => () => {};

export default function Login() {
  // Wait for React's submit and click handlers before enabling the form.
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [join, setJoin] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [invitation, setInvitation] = useState("");
  useEffect(() => {
    const mode = new URLSearchParams(location.search).get("identity");
    if (mode === "ok" || mode === "linked") {
      localStorage.setItem("nexus-session-event", String(Date.now()));
      location.replace(mode === "linked" ? "/#settings" : "/");
      return;
    }
    const invite = new URLSearchParams(location.hash.slice(1)).get("enroll");
    const id = setTimeout(() => {
      if (invite || mode) history.replaceState(null, "", "/login");
      if (mode === "failed")
        setError("Sign-in failed. Sign in by email and link your account in Settings first.");
      if (invite && /^[0-9a-f]{64}$/.test(invite)) {
        setInvitation(invite);
        setJoin(true);
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      await request(
        invitation ? "/auth/activate" : join ? "/auth/register" : "/auth/login",
        "POST",
        invitation ? { ...fields, invitation } : fields,
      );
      localStorage.setItem("nexus-session-event", String(Date.now()));
      window.location.replace("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="login-grid">
      <section className="relative">
        <p className="eyebrow">Personal intelligence system</p>
        <h1 className="mt-5">
          Your research.
          <br />
          <span className="accent">Your next steps.</span>
        </h1>
        <p className="muted max-w-96 leading-7">
          Find a passage, check the source and turn what you learn into a task in your private
          workspace.
        </p>
        <svg className="login-orbit" viewBox="0 0 480 178" fill="none" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              stroke="currentColor"
              strokeWidth=".85"
              d={`M-10 ${62 + i * 3} C110 ${255 - i * 9} 162 ${-85 + i * 8} 266 ${66 + i * 2} S420 ${150 - i * 5} 500 ${53 + i * 3}`}
            />
          ))}
        </svg>
      </section>
      <div>
        <form className="panel form-panel" method="post" onSubmit={submit}>
          <h2>
            {join ? <UserRoundPlus /> : <LockKeyhole />}
            {join ? "Create an account" : "Sign in"}
          </h2>
          {join && (
            <label>
              Display name
              <input name="display_name" required maxLength={80} autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={join ? 12 : 1}
              maxLength={128}
              autoComplete={join ? "new-password" : "current-password"}
            />
          </label>
          {join && <p className="muted text-xs mt-2">Use 12–128 characters.</p>}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button className="submit" disabled={!ready || busy}>
            {busy ? "Please wait…" : join ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>
          {!hosted && (
            <button
              type="button"
              disabled={!ready || busy}
              className="accent block mx-auto text-sm mt-6"
              onClick={() => {
                setJoin(!join);
                setError("");
              }}
            >
              {join ? "Already registered? Sign in" : "New here? Create an account"}
            </button>
          )}
        </form>
        {!join && <Identities />}
      </div>
    </div>
  );
}
