"use client";

import { GoogleReviews } from "./center/google";
import { Workflows, WorkflowApprovals } from "./center/workflows";

import { useState, useEffect, useRef } from "react";
import {
  Activity,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  X,
} from "lucide-react";
import { maintenanceTick, request, type Profile } from "./api";
import Brand from "./brand";
import {
  Context,
  dueItems,
  matches,
  modules,
  pending,
  pretty,
  tabs,
  type Data,
  type Edit,
  type Tab,
} from "./center/data";
import Editor from "./center/editor";
import Chat from "./center/chat";
import Overview from "./center/overview";
import dynamic from "next/dynamic";
import { Career, Gate, Developer, References } from "./center/records";
import { Calendar, InboxView, Settings, Audit } from "./center/workspace";
import Tasks from "./tasks";
import Research from "./research";
import Knowledge from "./center/knowledge";

const SavedTest = dynamic(() => import("./center/exams/practice").then((m) => m.SavedTest));
const ExamHub = dynamic(() => import("./center/exams"), {
  loading: () => <p role="status">Loading exam catalogue…</p>,
});

type Popup = "profile" | "alerts" | "agents" | "search" | null;
function selected(): Tab {
  return tabs.find((t) => "#" + t === window.location.hash) ?? "overview";
}

export default function Dashboard({ initial }: { initial: Profile }) {
  const [user, setUser] = useState(initial);
  const [data, setData] = useState<Data>();
  const [tab, setTab] = useState<Tab>("overview");
  const [collapsed, collapse] = useState(false);
  const [drawer, openDrawer] = useState(false);
  const [popup, pop] = useState<Popup>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [editor, edit] = useState<Edit>();
  const [busy, setBusy] = useState(false);
  const [searchingPDF, setSearchingPDF] = useState(false);
  const [error, setError] = useState("");
  const searchBox = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!drawer) return;
    const trigger = menuButton.current;
    closeButton.current?.focus();
    return () => trigger?.focus();
  }, [drawer]);
  const version = useRef(0);
  const writing = useRef(false);
  useEffect(() => {
    if (!data?.system.serverless || user.role === "viewer") return;
    let checking=false;
    const tick=async()=>{
      if (checking||document.hidden)return;
      checking=true;
      try { await maintenanceTick(); }
      catch{setError("Background check delayed. Open Workflows to check the last run.");}
      finally{checking=false;}
    };
    const start=setTimeout(tick,1500);
    const timer=setInterval(tick,60000);
    window.addEventListener("nexus:tick",tick);
    window.addEventListener("nexus:workflows",tick);
    return ()=>{clearTimeout(start);clearInterval(timer);window.removeEventListener("nexus:tick",tick);window.removeEventListener("nexus:workflows",tick);};
  },[data?.system.serverless, user.role]);

  async function load() {
    const id = ++version.current;
    try {
      const result = await request<Data>("/dashboard");
      if (id === version.current) {
        setData(result);
        setError("");
      }
    } catch (e) {
      if (id === version.current) setError((e as Error).message);
    }
  }
  useEffect(() => {
    function route() {
      setTab(selected());
      openDrawer(false);
      pop(null);
      setSearch("");
      edit(undefined);
      window.scrollTo(0, 0);
    }
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        pop(null);
        openDrawer(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchBox.current?.focus();
        pop("search");
      }
    }
    function outside(e: PointerEvent) {
      if (!(e.target as Element).closest(".popover-anchor")) pop(null);
    }
    function changed(e: StorageEvent) {
      if (e.key === "nexus-session-event") window.location.reload();
    }
    function refresh() {
      if (!document.hidden && !writing.current) void load();
    }
    const timer = setInterval(refresh, 60000);
    const start = setTimeout(() => {
      route();
      void load();
    }, 0);
    const desktop = window.matchMedia("(min-width:961px)");
    function leaveDrawer() {
      openDrawer(false);
    }
    desktop.addEventListener("change", leaveDrawer);
    window.addEventListener("hashchange", route);
    window.addEventListener("keydown", keys);
    window.addEventListener("pointerdown", outside);
    window.addEventListener("storage", changed);
    document.addEventListener("visibilitychange", refresh);
    document.addEventListener("nexus:developer", refresh);
    document.addEventListener("nexus:workflows", refresh);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
      desktop.removeEventListener("change", leaveDrawer);
      window.removeEventListener("hashchange", route);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("storage", changed);
      document.removeEventListener("visibilitychange", refresh);
      document.removeEventListener("nexus:developer", refresh);
      document.removeEventListener("nexus:workflows", refresh);
    };
  }, []);
  useEffect(() => {
    // A 30-day delay overflows the browser's signed 32-bit timer.
    let timer: ReturnType<typeof setTimeout>;
    function checkExpiry() {
      const remaining = Date.parse(user.expires_at) - Date.now() + 1000;
      if (remaining <= 0) window.location.reload();
      else timer = setTimeout(checkExpiry, Math.min(remaining, 86_400_000));
    }
    checkExpiry();
    return () => clearTimeout(timer);
  }, [user.expires_at]);
  function go(next: Tab) {
    if (selected() !== next) window.history.pushState(null, "", "#" + next);
    setTab(next);
    pop(null);
    openDrawer(false);
    setSearch("");
    edit(undefined);
    window.scrollTo(0, 0);
  }
  async function run(path: string, method: string, body?: object) {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await request<{ revoked?: boolean }>(path, method, body);
      await load();
      if (result?.revoked === false)
        setError(
          "Disconnected locally. Revocation unconfirmed. Remove NEXUS access in your Google account.",
        );
      return true;
    } catch (e) {
      await load();
      setError((e as Error).message);
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await request("/auth/logout", "POST");
      localStorage.setItem("nexus-session-event", String(Date.now()));
      window.location.replace("/login");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  if (!data)
    return (
      <main className="wrap py-20">
        {error ? (
          <div role="alert">
            {error}{" "}
            <button className="primary" onClick={load}>
              Try again
            </button>
          </div>
        ) : (
          <p role="status" className="muted">
            Loading command center…
          </p>
        )}
      </main>
    );

  const prefs = data.preferences;
  const enabled = data.agents.filter((a) => a.enabled);
  const waiting = pending(data);
  const alerts = [
    ...(data.workflow_alerts ? [{text:data.workflow_alerts+" workflow notifications",target:"workflows" as const}] : []),
    ...(data.github_alerts ? [{text:data.github_alerts+" developer alerts",target:"developer" as const}] : []),
    ...(data.finance_alerts ? [{text:data.finance_alerts+" RBI research alerts",target:"rbi" as const}] : []),
    ...(data.google.connected && data.google.briefing?.unread
      ? [{ text: data.google.briefing.unread + " important unread emails", target: "inbox" as const }]
      : []),
    ...(data.google.connected && prefs.approvals
      ? data.google.reviews
          .filter((r) => r.status === "pending")
          .map((r) => ({
            text: r.details.action === "send" ? "Review email" : "Review calendar event",
            target: "approvals" as const,
          }))
      : []),
    ...(prefs.approvals
      ? waiting.map((r) => ({
          text: "Review " + r.snapshot.length + " completed tasks",
          target: "approvals" as const,
        }))
      : []),
    ...(prefs.deadlines
      ? dueItems(data)
          .filter((d) => d.day <= data.today)
          .map((d) => ({ text: d.title + " · " + pretty(d.day), target: "calendar" as const }))
      : []),
  ];
  const results = query.trim()
    ? [
        ...tabs
          .filter((t) => matches(query, modules[t][0]))
          .map((t) => ({ title: modules[t][0], kind: "Page", action: () => go(t) })),
        ...(["tasks", "study", "jobs", "sources", "projects"] as const).flatMap((section) =>
          data[section]
            .filter((item) =>
              matches(query, ...Object.values(item).filter((v): v is string => typeof v === "string")),
            )
            .map((item) => ({
              title: item.title,
              kind: section,
              action: () => {
                pop(null);
                edit({ item, section });
              },
            })),
        ),
      ].slice(0, 10)
    : tabs.map((t) => ({ title: modules[t][0], kind: "Page", action: () => go(t) }));
  function toggle(name: Popup) {
    pop(popup === name ? null : name);
  }
  return (
    <Context.Provider value={{ data, user, go, edit, run, busy, search, setSearch }}>
      <div
        className={"center " + (collapsed ? "compact " : "") + (drawer ? "drawer " : "") + prefs.theme}
      >
        <a
          href="#content"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("content")?.focus();
          }}
          className="skip"
        >
          Skip navigation
        </a>
        {drawer && (
          <button className="scrim" aria-label="Dismiss menu" onClick={() => openDrawer(false)} />
        )}
        <aside className="rail" aria-label="Main menu">
          <div className="brand-row">
            <Brand />
            <button
              className="mobile icon"
              ref={closeButton}
              onClick={() => openDrawer(false)}
              aria-label="Close navigation"
            >
              <X />
            </button>
          </div>
          <nav aria-label="Workspace">
            {tabs.map((t) => {
              const [label, Icon] = modules[t];
              const groups: Partial<Record<Tab, string>> = {
                overview: "Workspace",
                career: "Intelligence",
                inbox: "Organize",
                audit: "System",
              };
              const group = groups[t];
              return (
                <div key={t}>
                  {group && <p className="group-title">{group}</p>}
                  <button
                    className="nav-item"
                    aria-current={tab === t ? "page" : undefined}
                    title={label}
                    aria-label={label}
                    onClick={() => go(t)}
                  >
                    <Icon />
                    <span>{label}</span>
                    {t === "approvals" && waiting.length > 0 && <b>{waiting.length}</b>}
                  </button>
                </div>
              );
            })}
          </nav>
          <button
            className="nav-item collapse-control"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => collapse(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            <span>Collapse sidebar</span>
          </button>
        </aside>
        <div className="stage" inert={drawer}>
          <header className="top">
            <button
              className="mobile icon"
              ref={menuButton}
              aria-label="Open navigation"
              aria-expanded={drawer}
              onClick={() => openDrawer(true)}
            >
              <Menu />
            </button>
            <div className="popover-anchor finder">
              <Search size={17} />
              <input
                ref={searchBox}
                type="search"
                value={query}
                aria-label="Global search"
                placeholder="Search workspace"
                onChange={(e) => {
                  setQuery(e.target.value);
                  pop("search");
                }}
                onFocus={() => pop("search")}
              />
              <kbd>Ctrl K</kbd>
              {popup === "search" && (
                <div className="popover">
                  {results.length === 0 && <p>No pages or records found.</p>}
                  {results.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        r.action();
                        setQuery("");
                      }}
                    >
                      {r.title}
                      <small>{r.kind}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <span className="top-date">
              {pretty(data.today, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </span>
            <div className="popover-anchor">
              <button
                className={"agent-indicator" + (searchingPDF ? " running" : "")}
                title="Agent activity in this tab"
                aria-expanded={popup === "agents"}
                aria-label={searchingPDF ? "Research agent searching PDF" : "Agent availability"}
                onClick={() => toggle("agents")}
              >
                <Activity size={15} />
                <span>{searchingPDF ? "Searching PDF" : enabled.length + " enabled"}</span>
              </button>
              {popup === "agents" && (
                <div className="popover">
                  <strong>Agent availability</strong>
                  <p>
                    {searchingPDF ? "Searching a PDF in this tab." : "No active search in this tab."}
                  </p>
                  {data.agents.map((a) => (
                    <p key={a.key}>
                      {a.key} · {a.enabled ? "Available locally" : "Unavailable"}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <button
              className="icon"
              disabled={busy}
              aria-label="Toggle theme"
              onClick={() =>
                run("/dashboard/preferences", "PUT", {
                  theme: prefs.theme === "dark" ? "light" : "dark",
                })
              }
            >
              {prefs.theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <div className="popover-anchor">
              <button
                className="icon"
                aria-label="Notifications"
                aria-expanded={popup === "alerts"}
                onClick={() => toggle("alerts")}
              >
                <Bell />
                {!!alerts.length && <i />}
              </button>
              {popup === "alerts" && (
                <div className="popover">
                  <strong>Notifications</strong>
                  {alerts.length === 0 ? (
                    <p>No alerts right now.</p>
                  ) : (
                    alerts.map((a, i) => (
                      <button key={i} onClick={() => go(a.target)}>
                        {a.text}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <div className="popover-anchor">
              <button
                className="avatar"
                aria-label="Profile menu"
                aria-expanded={popup === "profile"}
                onClick={() => toggle("profile")}
              >
                <b>{user.display_name.slice(0, 1).toUpperCase()}</b>
                <ChevronDown size={14} />
              </button>
              {popup === "profile" && (
                <div className="popover">
                  <strong>{user.display_name}</strong>
                  <p>{user.email}</p>
                  <button onClick={() => go("settings")}>My learning profile</button>
                  <button onClick={() => {
                    go("settings");
                    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('input[name="display_name"]')?.focus());
                  }}>Account settings</button>
                  <button onClick={logout}>
                    <LogOut size={15} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </header>
          <main id="content" tabIndex={-1}>
            {user.role === "viewer" && (
              <p className="panel mb-4 px-4 py-3 text-sm" role="status">
                Read-only workspace · Changes are disabled.
                {user.access_expires_at && " Access ends " + new Date(user.access_expires_at).toLocaleString() + "."}
              </p>
            )}
            {error && (
              <div className="warning" role="alert">
                {error}
                <button onClick={load}>Refresh</button>
              </div>
            )}
            {tab === "overview" && <Overview />}
            {tab === "chat" && <Chat refresh={load} />}
            {tab === "career" && <Career />}
            {tab === "workflows" && <Workflows />}
            {tab === "exams" && <ExamHub />}
            {tab === "gate" && <Gate />}
            {tab === "rbi" && <References rbiOnly />}
            {tab === "developer" && <Developer />}
            {tab === "knowledge" && <Knowledge />}
            <div data-research hidden={tab !== "research"}>
              <div className="title-line">
                <div>
                  <h1>Research Library</h1>
                  <p>Search a PDF on this computer or explore saved references.</p>
                </div>
              </div>
              <Research limit={prefs.passages} onActivity={setSearchingPDF} />
              <p className="muted text-sm my-4">
                PDF searches are temporary. Only references you add below are saved.
              </p>
              {tab === "research" && <References />}
            </div>
            {tab === "inbox" && <InboxView />}
            {tab === "calendar" && <Calendar />}
            {(tab === "tasks" || tab === "approvals") && <Tasks reviewsOnly={tab === "approvals"} />}
            {tab === "approvals" && <GoogleReviews />}
            {tab === "approvals" && <WorkflowApprovals />}
            {tab === "audit" && <Audit />}
            {tab === "settings" && (
              <Settings
                update={async (p) => {
                  setUser(p);
                  await load();
                }}
              />
            )}
          </main>
          {editor?.section === "study" && editor.item && "test_time" in editor.item && editor.item.test_time ? (
            <SavedTest item={editor.item} close={() => edit(undefined)} />
          ) : (
            editor && <Editor edit={editor} close={() => edit(undefined)} />
          )}
        </div>
      </div>
    </Context.Provider>
  );
}
