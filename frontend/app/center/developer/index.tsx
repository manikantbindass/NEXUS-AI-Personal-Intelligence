"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, GitBranch, GitFork, RefreshCw, ShieldCheck, Unplug } from "lucide-react";
import { request } from "../../api";
import { useCenter } from "../data";
import { type Home, type Detail, type Choice, root, date } from "./types";
import { Evidence } from "./evidence";
import { Project, Handoffs } from "./project";

function Branches() {
  return (
    <svg className="dev-graph" aria-hidden="true" viewBox="0 0 320 156" fill="none">
      <g stroke="currentColor" strokeWidth="2">
        <path d="M0 84H320" />
        <path d="M18 84C58 84 50 26 94 26H168C210 26 196 84 244 84" stroke="#96d1f8" />
        <path d="M92 84C132 84 118 137 162 137H314" stroke="#cbabfc" />
      </g>
      {[
        [28, 84],
        [92, 84],
        [127, 26],
        [186, 84],
        [244, 84],
        [216, 137],
        [294, 84],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={6}
          fill="#152320"
          stroke={y === 84 ? "currentColor" : y === 26 ? "#96d1f8" : "#cbabfc"}
          strokeWidth="3"
        />
      ))}
      <circle cx="244" cy="84" r="18" stroke="currentColor" opacity=".45" />
    </svg>
  );
}
export default function DeveloperHub() {
  const { search } = useCenter();
  const [home, setHome] = useState<Home>(),
    [detail, setDetail] = useState<Detail>(),
    [selected, select] = useState(""),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [rev, setRev] = useState(0),
    [tab, view] = useState("Repository"),
    [confirm, ask] = useState(""),
    [choices, show] = useState<Choice[]>(),
    [installation, install] = useState(0),
    [page, jump] = useState(1),
    [history, turn] = useState(1);
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const h = await request<Home>("/github");
        if (!live) return;
        setHome(h);
        if (new URLSearchParams(location.search).get("github") === "failed" && !h.login)
          fail("Authorization failed or was cancelled. Check GitHub App settings and try again.");
        const id = h.repositories.find((r) => r.id === selected)?.id || h.repositories[0]?.id;
        const d = id ? await request<Detail>(root + id + "?page=" + history) : undefined;
        if (live) setDetail(d);
      } catch (e) {
        if (live) {
          fail((e as Error).message);
          setDetail(undefined);
        }
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, [selected, rev, history]);
  function change(id: string) {
    if (id === selected && detail?.id === id) return;
    select(id);
    setDetail(undefined);
    view("Repository");
    turn(1);
    ask("");
    fail("");
    say("");
  }
  async function handle(fn: () => Promise<void>) {
    if (busy) return false;
    setBusy(true);
    fail("");
    say("");
    try {
      await fn();
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function act(path: string, body?: object, method = "POST") {
    return handle(async () => {
      try {
        const r = await request<{ revoked?: boolean; id?: string }>(path, method, body);
        if (path === "/github/repositories" && r.id) {
          show(undefined);
          change(r.id);
        }
        if (method === "DELETE") {
          change("");
          show(undefined);
          setHome(undefined);
          if (r?.revoked === false)
            say("Disconnected locally. Revoke the grant in GitHub settings.");
        }
        if (path.endsWith("/handoffs")) turn(1);
      } finally {
        setRev((v) => v + 1);
        ask("");
        document.dispatchEvent(new Event("nexus:developer"));
      }
    });
  }
  function browse(id = 0, p = 1) {
    void handle(async () => {
      const items = await request<Choice[]>("/github/choices?installation=" + id + "&page=" + p);
      install(id);
      jump(p);
      show(items);
    });
  }
  const repo = detail,
    p = repo?.snapshot[0];
  const account = home?.login;
  function remove(kind: string) {
    if (confirm !== kind) {
      ask(kind);
      return;
    }
    void act(kind === "account" ? "/github/connection" : root + repo?.id, undefined, "DELETE");
  }
  return (
    <div className="dev-hub stack" aria-busy={busy}>
      {error && (
        <div role="alert" className="warning">
          {error}
          <button
            onClick={() => {
              fail("");
              setRev((v) => v + 1);
            }}
          >
            Reload
          </button>
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {!home && !error && <p role="status">Loading developer workspace…</p>}
      {home && (
        <section className={"dev-banner " + (account ? "linked" : "")}>
          {!account && <Branches />}
          <div>
            <span className="dev-kicker">
              <GitFork size={16} /> {account ? "GitHub · @" + account : "GitHub disconnected"}
            </span>
            <h2>{account ? "Your repositories" : "Connect your GitHub projects"}</h2>
            <p>
              {account
                ? "Read-only access · " + home.repositories.length + " selected"
                : "Inspect changes, follow failed checks and turn project evidence into a coding plan."}
            </p>
          </div>
          <div className="actions">
            {account ? (
              <>
                <button className="primary" disabled={busy} onClick={() => browse()}>
                  Select repository
                </button>
                <button className="outline" disabled={busy} onClick={() => remove("account")}>
                  <Unplug size={15} />
                  Disconnect
                </button>
              </>
            ) : (
              <>
                <button
                  className="primary"
                  disabled={!home.configured || busy}
                  onClick={() =>
                    void handle(async () => {
                      const r = await request<{ url: string }>("/github/connect", "POST");
                      window.location.assign(r.url);
                    })
                  }
                >
                  Connect GitHub <ArrowUpRight size={16} />
                </button>
                <span className="dev-kicker">
                  <ShieldCheck size={15} />
                  Read only
                </span>
              </>
            )}
          </div>
          {!account && !home.configured && (
            <details>
              <summary>GitHub App setup required</summary>
              <p>
                Configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in the server environment.
                Follow docs/github-setup.md for callback and permission settings. Your local
                projects remain available below.
              </p>
            </details>
          )}
        </section>
      )}
      {choices && (
        <section className="box stack">
          <div className="row">
            <h2>{installation ? "Choose a repository" : "Choose an installation"}</h2>
            <button className="outline" onClick={() => show(undefined)}>
              Close
            </button>
          </div>
          {!choices.length && <p>No available results. Check your GitHub App installation.</p>}
          {choices.map((c) => (
            <button
              disabled={busy}
              className="record"
              key={c.id}
              onClick={() =>
                installation
                  ? void act("/github/repositories", { installation, page, remote: c.id })
                  : browse(c.id)
              }
            >
              <GitBranch size={16} />
              {c.name}
            </button>
          ))}
          <div className="actions">
            {!!installation && <button onClick={() => browse()}>Installations</button>}
            {page > 1 && <button onClick={() => browse(installation, page - 1)}>Previous</button>}
            {choices.length === 50 && (
              <button onClick={() => browse(installation, page + 1)}>Next</button>
            )}
          </div>
        </section>
      )}
      {confirm && (
        <div className="warning">
          <span>
            {confirm === "account"
              ? "Revoke GitHub access and erase all local GitHub projects, snapshots and handoffs?"
              : "Erase this project's local snapshots, milestones and handoffs? The repository on GitHub is unchanged."}
          </span>
          <button disabled={busy} onClick={() => remove(confirm)}>
            Confirm removal
          </button>
          <button onClick={() => ask("")}>Cancel</button>
        </div>
      )}
      {account && !!home?.repositories.length && (
        <div className="dev-picker">
          {home.repositories
            .filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
            .map((r) => (
              <button
                key={r.id}
                className="outline"
                aria-pressed={r.id === repo?.id}
                disabled={busy}
                onClick={() => change(r.id)}
              >
                <GitBranch size={14} />
                {r.name}
              </button>
            ))}
        </div>
      )}
      {busy && <p role="status">Updating your workspace…</p>}
      {account && repo && (
        <>
          <div className="dev-head">
            <div>
              <a href={"https://github.com/" + repo.name} target="_blank" rel="noreferrer">
                {repo.name} ↗
              </a>
              <p>
                Saved snapshot · {date(repo.synced)} {repo.monitored ? " · Monitoring on" : ""}
              </p>
            </div>
            <div className="actions">
              <button
                disabled={busy}
                className="primary"
                onClick={() => void act(root + repo.id + "/sync")}
              >
                <RefreshCw size={15} />
                Sync now
              </button>
              <button disabled={busy} onClick={() => remove("repo")}>
                Unselect
              </button>
            </div>
          </div>
          {repo.problem && (
            <div className="warning">Refresh failed · {repo.problem} Showing last saved data.</div>
          )}
          {p && (
            <div className="dev-stats">
              {[
                ["Latest check", repo.run[0]?.status || "Unknown"],
                ["Open PRs", repo.pull.length],
                ["Open issues", repo.issue.length],
                ["Milestones done", repo.milestone.filter((m) => m.done).length],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong className={v === "failure" ? "bad" : ""}>{v}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="dev-tabs">
            {["Repository", "Project", "Reviews", "Actions", "Codex", "Alerts"].map((t) => (
              <button key={t} aria-pressed={t === tab} onClick={() => view(t)}>
                {t}
                {t === "Alerts" && repo.alert.some((a) => a.unread) ? " •" : ""}
              </button>
            ))}
          </div>
          <fieldset disabled={busy} className="stack" key={repo.id}>
            {tab === "Project" ? (
              <Project repo={repo} act={act} />
            ) : tab === "Codex" ? (
              <Handoffs repo={repo} act={act} page={history} turn={turn} />
            ) : (
              <Evidence repo={repo} act={act} tab={tab} />
            )}
          </fieldset>
        </>
      )}
    </div>
  );
}
