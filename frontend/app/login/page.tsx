"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Brand from "../brand";
import Aurora from "./aurora";
import Sections from "./sections";
import Identities from "../identity";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  User,
  Play,
  Pause,
  Sparkles,
  ShieldCheck,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { request, hosted } from "../api";

const subscribe = () => () => {};

export default function Login() {
  // Wait for React's submit and click handlers before enabling the form.
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [trial, setTrial] = useState(false);
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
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
      const fields = { ...Object.fromEntries(new FormData(event.currentTarget)), remember };
      await request(
        invitation
          ? "/auth/activate"
          : trial
            ? "/auth/trial"
            : join
              ? "/auth/register"
              : "/auth/login",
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

  function changeMode(create: boolean, free = false) {
    if (busy || invitation) return;
    setJoin(create);
    setTrial(free);
    setShow(false);
    setError("");
    setMenu(false);
    document.getElementById("access")?.scrollIntoView({ block: "center" });
  }
  const start = () => changeMode(true, true);
  return (
    <>
      <div className="nl-intro" id="overview">
        <Aurora paused={paused} />
        <header className="nl-inner">
          <a href="#overview" aria-label="NEXUS AI home">
            <Brand />
          </a>
          <nav aria-label="Page" className={menu ? "menu-on" : ""} onClick={() => setMenu(false)}>
            <a href="#overview">Overview</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="nl-actions">
            {!invitation && (
              <button onClick={start} disabled={busy || !ready}>
                Start free trial <ArrowUpRight size={16} />
              </button>
            )}
            <button
              className="nl-menu"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <div className="nl-inner nl-fold">
          <div className="nl-copy">
            <p className="nl-label">
              <Sparkles size={16} strokeWidth={1.5} /> Personal intelligence
            </p>
            <h1>
              Your world,
              <br />
              <em>in focus.</em>
            </h1>
            <p>
              Bring research, study plans, career opportunities and daily tasks together in one
              private AI workspace.
            </p>
            <a
              href="#tour"
              className="watch"
              onClick={() => {
                const v = document.querySelector("video");
                if (v) void v.play().catch(() => {});
              }}
            >
              <span>
                <Play size={15} fill="currentColor" />
              </span>{" "}
              Watch the tour <small>0:18</small>
            </a>
          </div>
          <div className="nl-login" id="access">
            <h2>
              {invitation
                ? "Activate NEXUS"
                : trial
                  ? "Start your free trial"
                  : join
                    ? "Create an account"
                    : "Welcome back"}
            </h2>
            <p>
              {trial
                ? "Seven days of access. No card required."
                : join
                  ? "Set up your private workspace."
                  : "Sign in to your NEXUS AI workspace."}
            </p>
            <form method="post" onSubmit={submit} key={join ? "join" : "login"}>
              {join && (
                <>
                  <label htmlFor="display">Display name</label>
                  <div className="nl-input">
                    <User />
                    <input
                      name="display_name"
                      id="display"
                      autoComplete="name"
                      required
                      maxLength={80}
                      placeholder="Your name"
                    />
                  </div>
                </>
              )}
              <label htmlFor="address">Email address</label>
              <div className="nl-input">
                <Mail />
                <input
                  id="address"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                />
              </div>
              <label htmlFor="pass">Password</label>
              <div className="nl-input">
                <LockKeyhole />
                <input
                  id="pass"
                  name="password"
                  type={show ? "text" : "password"}
                  required
                  minLength={join ? 12 : 1}
                  maxLength={128}
                  autoComplete={join ? "new-password" : "current-password"}
                  placeholder={join ? "12–128 characters" : "Enter your password"}
                />
                <button
                  type="button"
                  aria-label={show ? "Hide characters" : "Show characters"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
              <label className="nl-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  disabled={busy}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                Stay signed in for 30 days
              </label>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button className="submit nl-solid" disabled={!ready || busy}>
                {busy
                  ? "Please wait…"
                  : trial
                    ? "Start 7-day free trial"
                    : join
                      ? "Create account"
                      : "Sign in"}{" "}
                <ArrowRight size={18} />
              </button>
            </form>
            {!join && <Identities remember={remember} />}
            {!invitation && (
              <div className="nl-switch">
                {join ? "Already registered? " : "New to NEXUS? "}
                <button disabled={busy || !ready} onClick={join ? () => changeMode(false) : start}>
                  {join ? "Sign in" : "Try free for 7 days"}
                </button>
                {!hosted && !join && (
                  <button
                    className="local-create"
                    disabled={busy || !ready}
                    onClick={() => changeMode(true)}
                  >
                    New here? Create an account
                  </button>
                )}
              </div>
            )}
            <div className="nl-secure">
              <ShieldCheck size={15} />
              {trial ? "No automatic charges" : "Secure sign-in"}
            </div>
          </div>
        </div>
        <div className="nl-inner nl-bottom">
          <a href="#tour">
            <ChevronDown size={17} /> Scroll to explore
          </a>
          <button
            aria-label={paused ? "Play background animation" : "Pause background animation"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
      </div>
      <Sections start={start} />
    </>
  );
}
