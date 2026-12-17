import { useState } from "react";
import { Panel, LinkOut } from "../ui";
import { useCenter, clock } from "../data";
import { type Props, periods, form } from "./types";
export function Settings({ s }: Props) {
  const { busy, run } = useCenter(),
    p = s.prefs;
  return (
    <form
      className="career-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = form(e.currentTarget),
          inputs = new FormData(e.currentTarget);
        const feeds = Object.fromEntries(
          s.feeds.filter((t) => Number(f[t.key])).map((t) => [t.key, Number(f[t.key])]),
        );
        await run("/rbi/preferences", "PUT", {
          feeds,
          alerts: inputs.getAll("alerts"),
          reports: inputs.getAll("reports"),
          year: Number(f.year) || null,
          at: f.at,
          lead: Number(f.lead),
        });
      }}
    >
      <Panel title="Monitoring and reports">
        <div className="career-stack">
          <p>
            Scheduled reads and reports require a running API. Reports use your workspace timezone ·{" "}
            {s.timezone}. Weekly on Sunday and monthly on the final day. No external notifications.
          </p>
          <div className="career-grid">
            <label>
              Grade B General year
              <input
                name="year"
                type="number"
                placeholder="Select a year"
                defaultValue={p.year ?? ""}
                min="2000"
                max="2100"
              />
            </label>
            <label>
              Report time
              <input name="at" type="time" defaultValue={p.at} required />
            </label>
            <label>
              Deadline notice in days
              <input name="lead" type="number" min={0} max={60} defaultValue={p.lead} required />
            </label>
          </div>
          <b>Scheduled reports</b>
          <div className="filters">
            {periods.map((t) => (
              <label key={t} className="toggle-field">
                <input type="checkbox" name="reports" defaultChecked={p.reports.includes(t)} value={t} />
                {t}
              </label>
            ))}
          </div>
          <b>Alert topics</b>
          <div className="filters">
            {s.topics.map((t) => (
              <label key={t} className="toggle-field">
                <input type="checkbox" name="alerts" defaultChecked={p.alerts.includes(t)} value={t} />
                {t}
              </label>
            ))}
          </div>
          <p>
            {s.next_run
              ? "Next scheduled check · " + clock(s.next_run, s.timezone)
              : "No scheduled checks"}
          </p>
          <button className="primary" disabled={busy}>
            Save monitoring preferences
          </button>
        </div>
      </Panel>
      <Panel title="Primary sources">
        <div className="career-stack">
          <p>
            Check one public feed now or choose an interval and save. A failed check keeps previously
            received material. Wait 15 minutes between manual checks of the same source.
          </p>
          {s.feeds.map((x) => {
            const check = s.checks[x.key];
            return (
              <div key={x.key} className="record">
                <span className="grow">
                  <b>
                    {x.name} · {x.category}
                  </b>
                  <small>
                    {check ? check.status + " · " + clock(check.attempt, s.timezone) : "Unchecked"}
                    {check?.status === "Success"
                      ? " · " + check.added + " added · " + check.updated + " revised"
                      : ""}
                  </small>
                  <small>
                    Last success · {check?.success ? clock(check.success, s.timezone) : "None"}
                  </small>
                  <LinkOut url={x.url}>{x.method} source</LinkOut>
                </span>
                <select
                  aria-label={x.name + " " + x.category + " interval"}
                  name={x.key}
                  defaultValue={p.feeds[x.key] || 0}
                >
                  <option value={0}>Manual</option>
                  {[6, 12, 24, 168].map((n) => (
                    <option key={n} value={n}>
                      Every {n}h
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="outline"
                  disabled={busy}
                  onClick={() => run("/rbi/check/" + x.key, "POST", {})}
                >
                  Check now
                </button>
              </div>
            );
          })}
          <button className="primary" disabled={busy}>
            Save source intervals
          </button>
        </div>
      </Panel>
      <Panel title="Manual research directory">
        <div className="career-stack">
          <p>
            Open a publisher yourself. Directory links are not monitored. Use the library to record a
            dated source.
          </p>
          {Object.entries(s.directory).map(([category, links]) => (
            <div key={category}>
              <b>{category}</b>
              <div className="filters">
                {Object.entries(links).map(([name, host]) => (
                  <LinkOut key={name} url={"https://" + host + "/"}>
                    {name}
                  </LinkOut>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </form>
  );
}
export function Importer({ s }: Props) {
  const { busy, run } = useCenter();
  const [message, set] = useState("");
  return (
    <Panel title="Record a publication">
      <div className="career-stack">
        <p>
          Record only material you may use. Your entries stay unverified. Reuse the URL or institution
          and identifier for a revision. NEXUS never downloads an entered URL.
        </p>
        <form
          className="career-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget,
              v = form(f);
            let points;
            try {
              points = JSON.parse(v.points || "[]");
            } catch {
              set("Invalid observation JSON.");
              return;
            }
            if (
              await run("/rbi/imports", "POST", [
                {
                  ...v,
                  points,
                  event: v.event || null,
                  effective: v.effective || null,
                  deadline: v.deadline || null,
                },
              ])
            ) {
              set("Source processed. Identical versions appear once.");
              f.reset();
            } else set("Check the dates, source and units.");
          }}
        >
          <div className="career-grid">
            {[
              ["title", "Publication title"],
              ["institution", "Issuer"],
              ["category", "Document category"],
              ["url", "Original HTTPS link"],
              ["published", "Publication date"],
            ].map(([k, label]) => (
              <label key={k}>
                {label}
                <input
                  name={k}
                  type={k === "url" ? "url" : k === "published" ? "date" : "text"}
                  required
                  max={k === "published" ? s.today : undefined}
                />
              </label>
            ))}
            <label>
              Source type
              <select name="source_class">
                <option>Unknown</option>
                <option>Primary</option>
                <option>Secondary</option>
              </select>
            </label>
            <label>
              Subject
              <select name="topic">
                {s.topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Source summary
            <textarea name="summary" required minLength={3} rows={3} />
          </label>
          <details>
            <summary>Dates, provisions and indicators</summary>
            <div className="career-grid">
              {[
                "event",
                "effective",
                "deadline",
                "reference",
                "section",
                "identifier",
                "revision",
                "department",
                "affected",
                "provisions",
                "rationale",
                "tags",
              ].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    name={k}
                    type={["event", "effective", "deadline"].includes(k) ? "date" : "text"}
                  />
                </label>
              ))}
            </div>
            <p>
              Use ISO dates for Decision, Daily and Weekly. Monthly uses YYYY-MM, Quarterly uses YYYY-Q1,
              Annual uses YYYY. Prefix fiscal years with FY and use the ending year.
            </p>
            <label>
              Observations JSON
              <textarea
                name="points"
                rows={5}
                placeholder='[{"name":"Repo","unit":"%","frequency":"Decision","period":"YYYY-MM-DD","value":"replace with verified number","status":"Reported"}]'
              />
            </label>
            <p>
              {Object.entries(s.units)
                .map(([k, v]) => k + " (" + v + ")")
                .join(" · ")}
            </p>
          </details>
          <button className="primary" disabled={busy}>
            Save publication
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      </div>
    </Panel>
  );
}
