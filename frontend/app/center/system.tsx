import {
  Activity,
  ArrowUpRight,
  BookOpenText,
  Workflow,
  ShieldCheck,
  CodeXml,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { useCenter, clock, pending } from "./data";
import { Panel } from "./ui";

export type System = {
  workers: Record<string, boolean>;
  serverless?: boolean;
  active: number;
  next_name: string | null;
  next_time: string | null;
  latest: string | null;
  notice: string | null;
  approvals: number;
  completed: number;
  failed: number;
  documents: number;
  used: number;
  limit: number;
  chunks: number;
  embedded: number;
  searches: number;
  model: string | null;
  model_requests: number;
  model_limit: number;
  tokens: number | null;
  attempts: number;
  repo_problem: boolean;
};

export function SystemOverview() {
  const { data, user, go } = useCenter();
  const s = data.system;
  const project = data.projects[0];
  const running = Object.values(s.workers).filter(Boolean).length;
  const reviews =
    s.approvals +
    pending(data).length +
    (data.google.connected ? data.google.reviews.filter((r) => r.status === "pending").length : 0);
  const connections = [
    data.google.connected ? "Google" : "",
    data.github_connected ? "GitHub" : "",
  ].filter(Boolean);
  const warnings = [
    data.google.connected && data.google.failure ? "Google sync needs attention" : "",
    s.repo_problem ? "Review GitHub sync" : "",
    s.used >= s.limit * 1048576 * 0.8 ? "Library above 80%" : "",
    s.model_requests >= s.model_limit * 0.8 ? "Model budget above 80%" : "",
  ].filter(Boolean);
  const rows = [
    [
      "Workflows",
      s.active + " active",
      s.next_time ? s.next_name + " · " + clock(s.next_time, user.timezone) : "No scheduled run",
      Workflow,
      "workflows",
    ],
    [
      "Approvals",
      reviews + " waiting",
      s.notice || "No unread workflow notices",
      ShieldCheck,
      "approvals",
    ],
    [
      "Knowledge",
      s.documents + " files",
      s.chunks + " indexed passages",
      BookOpenText,
      "knowledge",
    ],
    [
      "Development",
      project ? project.progress + "% complete" : "No project yet",
      project?.title || "Open your portfolio",
      CodeXml,
      "developer",
    ],
  ] as const;
  return (
    <section className="box service" aria-label="System health">
      <div className="service-head">
        <h2>
          <Activity size={18} />
          System health
        </h2>
        <small className={running === 7 ? "service-ready" : ""}>
          API online · {s.serverless ? "On demand + daily checks" : running+"/7 workers reporting"}
        </small>
        <button onClick={() => go("settings")}>
          {connections.length ? connections.join(" + ") + " connected" : "Manage integrations"}{" "}
          <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="service-cards">
        {rows.map(([name, value, desc, Icon, tab]) => (
          <button key={name} onClick={() => go(tab)}>
            <small>
              <Icon size={15} />
              {name}
            </small>
            <strong>{value}</strong>
            <small>{desc}</small>
          </button>
        ))}
      </div>
      {(s.latest || s.notice || warnings.length > 0) && (
        <div className="service-head">
          {s.latest && (
            <button onClick={() => go("workflows")}>
              Latest report · {s.latest} <ArrowUpRight size={15} />
            </button>
          )}
          {s.notice && (
            <button onClick={() => go("workflows")}>
              Workflow notifications · {data.workflow_alerts}
            </button>
          )}
          {!!warnings.length && <p role="status">{warnings.join(" · ")}</p>}
        </div>
      )}
    </section>
  );
}

export function SystemSettings() {
  const { data, go, busy, run } = useCenter();
  const { system: s, preferences: p } = data;
  const [saved, setSaved] = useState(false);
  return (
    <div className="split">
      <Panel title="Agent permissions" icon={ShieldCheck}>
        <form
          className="preferences"
          key={JSON.stringify(p)}
          onChange={() => setSaved(false)}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setSaved(
              await run("/dashboard/preferences", "PUT", {
                disabled_agents: data.agents.filter((a) => !f.has(a.key)).map((a) => a.key),
                allow_model: f.has("allow_model"),
              }),
            );
          }}
        >
          <small>
            Allow these specialists in Assistant and workflow steps. Provider connections and sync
            schedules are managed separately.
          </small>
          <div className="service-options">
            {data.agents.map((a) => (
              <label className="toggle-field" key={a.key}>
                <input
                  type="checkbox"
                  name={a.key}
                  defaultChecked={!p.disabled_agents.includes(a.key)}
                />
                {a.key}
              </label>
            ))}
          </div>
          <label className="toggle-field">
            <input type="checkbox" name="allow_model" defaultChecked={p.allow_model} />
            Allow optional model routing in chat
          </label>
          <small>
            Each request still needs your opt-in. Only the instruction goes to the routing provider.
          </small>
          <button className="primary" disabled={busy}>
            Save permissions
          </button>
          {saved && <small role="status">Permissions saved.</small>}
        </form>
      </Panel>
      <Panel title="Usage and limits" icon={SlidersHorizontal}>
        <div className="service-options usage">
          <strong>Knowledge storage</strong>
          <progress aria-label="Knowledge storage" value={s.used} max={s.limit * 1048576} />
          <small>
            {(s.used / 1048576).toFixed(2)} of {s.limit} MiB · {s.embedded} passages embedded ·{" "}
            {s.searches} searches
          </small>
          <strong>Model routing · {s.model || "Local only"}</strong>
          <progress aria-label="Model requests" value={s.model_requests} max={s.model_limit} />
          <small>
            Last 24 hours · {s.model_requests} of {s.model_limit} opt-ins · {s.attempts} recorded
            attempts ·{" "}
            {s.tokens === null ? "No token counts reported" : s.tokens + " reported tokens"}. Counts
            exclude encrypted traces.
          </small>
          <small>
            Workflow history · {s.completed} completed · {s.failed} failed
          </small>
          <div className="service-head">
            <button className="outline" onClick={() => go("knowledge")}>
              Manage data
            </button>
            <button className="outline" onClick={() => go("workflows")}>
              Schedules and notifications
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
