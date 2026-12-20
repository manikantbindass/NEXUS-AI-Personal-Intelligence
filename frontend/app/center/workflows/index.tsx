"use client";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarCheck,
  ChartNoAxesCombined,
  CodeXml,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  Sunrise,
  Sunset,
} from "lucide-react";
import { request } from "../../api";
import { clock, useCenter } from "../data";
import { root, timing, blank, changed, type Spec, type Overview, type Detail } from "./types";
import { Builder } from "./builder";
import { Inspect } from "./inspect";
export { WorkflowApprovals } from "./inspect";
const icons = [
  Sunrise,
  BriefcaseBusiness,
  CodeXml,
  Sunset,
  CalendarCheck,
  ChartNoAxesCombined,
  GraduationCap,
  BookOpen,
  Layers,
];
const sections = ["Library", "Runs", "Notifications", "Events"];
type Draft = { spec: Spec; id?: string; version?: number };

export function Workflows() {
  const { user, go } = useCenter();
  const [data, set] = useState<Overview>();
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const [version, refresh] = useState(0);
  const [tab, choose] = useState(0);
  const [page, paginate] = useState(0);
  const [draft, edit] = useState<Draft>();
  const [focus, inspect] = useState("");
  const [detail, show] = useState<Detail>();
  const zone = user.timezone;
  function open(t: number, id = "") {
    choose(t);
    paginate(0);
    edit(undefined);
    inspect(id);
    show(undefined);
    fail("");
    window.scrollTo(0, 0);
  }
  function editor(d: Draft) {
    edit(d);
    fail("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    let active = true,
      loading = false;
    async function load() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const [view, current] = await Promise.all([
          request<Overview>(
            root + (tab ? "?" + ["", "page", "notices", "events"][tab] + "=" + page : ""),
          ),
          focus ? request<Detail>(root + "/runs/" + focus) : undefined,
        ]);
        if (active) {
          set(view);
          show(current);
        }
      } catch (e) {
        if (active) fail((e as Error).message);
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = setInterval(load, focus ? 3000 : 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [focus, page, tab, version]);
  async function act(path: string, body?: object, method = "POST", mode = "") {
    lock(true);
    fail("");
    try {
      const res = await request<{ id?: string }>(root + path, method, body ?? {});
      if (mode === "save") open(0);
      if (mode === "run" && res.id) open(1, res.id);
      refresh((v) => v + 1);
      changed();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
    }
  }
  function save(spec: Spec) {
    void act(
      draft?.id ? "/" + draft.id + "?version=" + draft.version : "",
      spec,
      draft?.id ? "PUT" : "POST",
      "save",
    );
  }
  const counts = data?.counts ?? {};
  const total = data ? [0, data.runs.length, data.notices.length, data.history.length][tab] : 0;
  return (
    <div className="wf wf-stack">
      <div className="title-line">
        <div>
          <h1>Workflows</h1>
          <p>Schedule specialist agents and review their work.</p>
        </div>
        {!draft && (
          <div className="wf-buttons">
            <button
              className="outline"
              aria-label="Refresh workflows"
              onClick={() => {
                fail("");
                refresh((v) => v + 1);
              }}
            >
              <RefreshCw />
            </button>
            <button className="primary" onClick={() => editor({ spec: blank })}>
              <Plus /> New workflow
            </button>
          </div>
        )}
      </div>
      {!data && !error && <p role="status">Loading workflows…</p>}
      {data && !draft && (
        <>
          <div className="wf-metrics">
            {[
              ["Active", data.flows.filter((f) => f.status === "ACTIVE").length],
              ["Running", counts.RUNNING],
              ["Completed", counts.COMPLETED],
              ["Failed", counts.FAILED],
              ["Awaiting approval", counts.WAITING_FOR_APPROVAL],
            ].map(([k, v], i) => (
              <button key={k} onClick={() => (i === 4 ? go("approvals") : open(i ? 1 : 0))}>
                <small>{k}</small>
                <strong>{v || 0}</strong>
              </button>
            ))}
          </div>
          <div className="wf-tabs">
            {sections.map((name, i) => (
              <button key={name} aria-pressed={tab === i} onClick={() => open(i)}>
                {name}
                {i === 2 && data.notices.some((n) => n.unread) && <b aria-label="Unread"> •</b>}
              </button>
            ))}
          </div>
          {tab === 0 && (
            <>
              {data.flows.map((f) => {
                const active = f.status === "ACTIVE";
                const change = (status: string) =>
                  act("/" + f.id + "/state", { status, version: f.version });
                return (
                  <section key={f.id} className="box wf-stack">
                    <div className="wf-row">
                      <h2>{f.spec.name}</h2>
                      <span className="wf-tag">
                        {f.status} · v{f.version}
                      </span>
                    </div>
                    <p>
                      {timing(f.spec.schedule)}{" "}
                      {f.due && " · Next " + clock(f.due, f.spec.schedule.timezone)}
                    </p>
                    <div className="wf-nodes">
                      {f.spec.steps.map((n, i) => (
                        <span key={i}>
                          {i + 1} · {data.tools[n.tool]}
                        </span>
                      ))}
                    </div>
                    <div className="wf-buttons">
                      {active && (
                        <button
                          disabled={busy}
                          className="primary"
                          onClick={() =>
                            act(
                              "/" + f.id + "/run",
                              { request_id: crypto.randomUUID(), version: f.version },
                              "POST",
                              "run",
                            )
                          }
                        >
                          Run now
                        </button>
                      )}
                      <button
                        disabled={busy}
                        className={active ? "outline" : "primary"}
                        onClick={() => change(active ? "PAUSED" : "ACTIVE")}
                      >
                        {active ? "Pause" : f.status === "PAUSED" ? "Resume" : "Activate"}
                      </button>
                      <button className="outline" onClick={() => editor(f)}>
                        Edit
                      </button>
                      {f.status !== "DRAFT" && (
                        <button disabled={busy} className="outline" onClick={() => change("DRAFT")}>
                          Deactivate
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
              <div className="wf-row">
                <h2>Starter workflows</h2>
                <small>Choose a template to customize before activating.</small>
              </div>
              <div className="wf-grid">
                {data.templates.map((s, i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={s.name}
                      className="box wf-card"
                      onClick={() => editor({ spec: s })}
                    >
                      <div className="wf-row">
                        <span>
                          <Icon size={21} />
                        </span>
                        <ArrowRight size={18} />
                      </div>
                      <strong>{s.name}</strong>
                      <small>{s.description}</small>
                      <div>{timing(s.schedule)}</div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {tab === 1 &&
            (focus ? (
              detail ? (
                <Inspect run={detail} data={data} busy={busy} act={act} back={() => open(1)} />
              ) : (
                <p>Loading execution…</p>
              )
            ) : (
              <>
                <div className="wf-row">
                  <h2>Execution history</h2>
                  <small>{zone}</small>
                </div>
                {data.runs.map((r) => (
                  <button key={r.id} className="box wf-row" onClick={() => open(1, r.id)}>
                    <span>
                      <strong>
                        {r.name} · v{r.version}
                      </strong>
                      <small>
                        {clock(r.created, zone)} · {r.trigger} · {r.duration ?? 0}s · {r.retries}{" "}
                        retries {r.reason}
                      </small>
                    </span>
                    <span className="wf-tag">{r.status.replaceAll("_", " ")}</span>
                  </button>
                ))}
                {!!data.runs.length && (
                  <section className="box wf-stack">
                    <h3>
                      <Activity size={18} /> Agent statistics · this page
                    </h3>
                    {Object.entries(data.agents).map(([k, a]) => (
                      <div className="wf-row" key={k}>
                        <strong>{k}</strong>
                        <small>
                          {a.attempts} attempts · {a.errors} errors · {a.ms} ms
                        </small>
                      </div>
                    ))}
                  </section>
                )}
              </>
            ))}
          {tab === 2 && (
            <>
              <small>Manage routine alerts in each workflow’s editor. Times in {zone}.</small>
              {data.notices.map((n) => (
                <div key={n.id} className="box wf-row">
                  <button onClick={() => open(1, n.run)}>
                    <strong>
                      {n.unread ? "● " : ""}
                      {n.message}
                    </strong>
                    <small>
                      {clock(n.created, zone)} · {n.priority} priority · {n.category} · {n.agent}
                    </small>
                  </button>
                  <button
                    disabled={busy}
                    className="outline"
                    onClick={() => act("/notices/" + n.id, { unread: !n.unread })}
                  >
                    {n.unread ? "Mark read" : "Mark unread"}
                  </button>
                </div>
              ))}
            </>
          )}
          {tab === 3 && (
            <>
              <small>Internal events and delivery history · {zone}</small>
              {data.history.map((e) => (
                <div className="box wf-row" key={e.id}>
                  <div>
                    <strong>
                      {e.kind} · {e.status}
                    </strong>
                    <small>
                      {clock(e.created, zone)} · {e.attempts} attempts · {e.deliveries} workflows
                      queued
                    </small>
                  </div>
                  {e.status === "dead" && (
                    <button
                      disabled={busy}
                      className="outline"
                      onClick={() => act("/events/" + e.id + "/retry")}
                    >
                      Retry event
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {tab > 0 && !focus && (
            <>
              {!total && <p className="box">No {sections[tab].toLowerCase()} on this page.</p>}
              {(page > 0 || total === data.size) && (
                <div className="wf-buttons">
                  <button className="outline" disabled={!page} onClick={() => paginate(page - 1)}>
                    Previous
                  </button>
                  <span>Page {page + 1}</span>
                  <button
                    className="outline"
                    disabled={total < data.size}
                    onClick={() => paginate(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
      {data && draft && (
        <Builder initial={draft.spec} data={data} save={save} busy={busy} close={() => open(0)} />
      )}
      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
