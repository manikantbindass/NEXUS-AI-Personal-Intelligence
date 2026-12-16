"use client";
import { useState, type ReactNode } from "react";
import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Clock3,
  FileText,
  GraduationCap,
  Radar,
  ScrollText,
  Target,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { useCenter, clock, matches } from "../data";
import { Bar, Empty, Filter, LinkOut, More, Panel, Status } from "../ui";
import { modes } from "../editor";
import { JobDetails } from "./job";
import { Resumes } from "./profile";
import { pairs, useCareer, type Counts, type Job, type Summary } from "./data";

const views = [
  ["Overview", BriefcaseBusiness],
  ["Discovery", Radar],
  ["Resumes", FileText],
  ["Matching", Target],
  ["Applications", Clock3],
  ["Interview practice", GraduationCap],
  ["Analytics", ChartNoAxesCombined],
  ["Reports", ScrollText],
] as const;

function Metrics({ s, open }: { s: Summary; open: (view: number, filter: string) => void }) {
  const a = s.analytics;
  return (
    <div className="career-metrics">
      {(
        [
          ["First seen today", a.new, 1, "Today"],
          ["Strong matches", a.bands.Strong || 0, 3, "Strong"],
          ["Published in 7 days", a.fresh, 1, "Fresh"],
          ["In progress", a.active, 4, "Active"],
          ["Upcoming interviews", a.upcoming.length, 4, "Interviews"],
          ["Follow-ups due", a.due.length, 4, "Follow-ups"],
        ] as const
      ).map(([title, n, v, f]) => (
        <button key={title} onClick={() => open(v, f)}>
          <span>
            {title}
            <ChevronRight size={14} />
          </span>
          <b>{n}</b>
        </button>
      ))}
    </div>
  );
}

function Boards({ s }: { s: Summary }) {
  const { busy, run } = useCenter();
  return (
    <Panel title="Job sources" icon={Radar} action={<More tab="settings" text="Configure boards" />}>
      <div className="career-stack">
        {s.settings.boards.length ? (
          <>
            <div className="filters">
              <button
                className="primary"
                disabled={busy}
                onClick={() => run("/career/discover", "POST", {})}
              >
                <RefreshCw size={14} />
                {busy ? "Checking…" : "Check boards"}
              </button>
              <small>
                {s.monitor.attempted
                  ? "Last check · " + clock(s.monitor.attempted, s.settings.timezone)
                  : "No completed check"}{" "}
                · {s.monitor.evaluated || 0} evaluated
              </small>
            </div>
            {s.settings.boards.map((b) => {
              const key = b.provider + ":" + b.slug.toLowerCase(),
                result = s.monitor.results?.[key];
              return (
                <div key={key}>
                  <b>{b.company}</b> · {key}
                  <p>
                    {result?.error || (result ? pairs(result) : "Awaiting check")}{" "}
                    {s.monitor.retry?.includes(key) && " · Retry scheduled"}
                  </p>
                </div>
              );
            })}
          </>
        ) : (
          <p>
            Add a public Greenhouse or Lever board in Settings to discover vacancies. You can also save
            an original job URL manually.
          </p>
        )}
        <small>
          {s.next_run
            ? "Next scheduled run · " +
              clock(s.next_run, s.settings.timezone) +
              " " +
              s.settings.timezone
            : "Automatic checks paused"}{" "}
          · Publication dates are shown only when supplied.
        </small>
      </div>
    </Panel>
  );
}

const filters = [
  "Today",
  "Fresh",
  "Strong",
  "Possible",
  "Stretch",
  "Poor",
  "Active",
  "Interviews",
  "Follow-ups",
  "Deadlines",
  "Closed",
];
function Listings({ s, view, start }: { s: Summary; view: number; start: string }) {
  const { run, busy } = useCenter();
  const [selected, select] = useState(""),
    [q, search] = useState(""),
    [filter, set] = useState(start),
    [mode, choose] = useState(""),
    [sort, order] = useState("Recommendation"),
    [limit, more] = useState(15);
  const a = s.analytics;
  const rows = s.jobs.filter((j) => {
    const t = j.tracking,
      m = j.match;
    if (view === 4 && t.stage === "Discovered" && !start) return false;
    if (
      !matches(
        q,
        j.title,
        j.company,
        j.skills,
        j.location,
        t.stage,
        j.source,
        ...m.mentions,
        ...m.optional,
        ...m.matched,
      ) ||
      (mode && mode !== j.mode)
    )
      return false;
    if (filter === "Today") return j.first === s.today;
    if (filter === "Fresh") return m.fresh && !m.closed;
    if (filter === "Active")
      return [
        "Applied",
        "Assessment pending",
        "Interview scheduled",
        "Interview completed",
        "Offer received",
        "Interview",
        "Offer",
      ].includes(t.stage);
    if (filter === "Interviews") return a.upcoming.includes(j.id);
    if (filter === "Follow-ups") return a.due.includes(j.id);
    if (filter === "Deadlines") return a.deadlines.includes(j.id);
    if (filter === "Closed") return m.closed;
    return !filter || (!m.closed && filter === m.band);
  });
  if (sort === "Fit") rows.sort((a, b) => b.match.score - a.match.score);
  if (sort === "First seen") rows.sort((a, b) => b.first.localeCompare(a.first));
  if (sort === "Publication") rows.sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  if (sort === "Deadline")
    rows.sort((a, b) => (a.match.deadline || "z").localeCompare(b.match.deadline || "z"));
  async function save(j: Job, stage: string) {
    await run("/career/jobs/" + j.id, "PUT", { ...j.tracking, stage });
  }
  return (
    <Panel
      title={views[view][0]}
      action={
        <Status>
          {rows.length} {rows.length === 1 ? "role" : "roles"}
        </Status>
      }
    >
      <div className="career-stack">
        <p className="muted">
          {s.current
            ? "Using your confirmed resume"
            : "Using self-reported Settings skills until a resume is confirmed"}{" "}
          · Scores are guidance. Verify each requirement at its source.
        </p>
        <div className="filters">
          <input
            type="search"
            aria-label="Find roles"
            placeholder="Role, skill, employer or stage"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <Filter name="All results" options={filters} value={filter} change={set} />
          <Filter name="All work modes" options={modes} value={mode} change={choose} />
          <select aria-label="Sort roles" value={sort} onChange={(e) => order(e.target.value)}>
            {["Recommendation", "Fit", "Publication", "First seen", "Deadline"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        {!rows.length && (
          <Empty>
            {view === 4
              ? "Save or shortlist a role from Discovery to track it here."
              : "No matching roles. Check your boards or save an opportunity."}
          </Empty>
        )}
        {rows.slice(0, limit).map((j) => (
          <article className="career-role" key={j.id}>
            <button
              className="career-heading"
              onClick={() => select(selected === j.id ? "" : j.id)}
              aria-expanded={selected === j.id}
            >
              <span className="career-score">
                {j.match.score}
                <small>/100</small>
              </span>
              <span>
                <b>{j.title}</b>
                <small>
                  {j.company} · {j.location} · {j.mode}
                </small>
                <small>
                  {j.source} · {j.published ? "Published " + j.published : "Publication unknown"} · First
                  seen {j.first}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
            <div className="filters">
              <Status>{j.match.band}</Status>
              <Status>{j.tracking.stage}</Status>
              {j.match.closed && <Status>Inactive</Status>}
              {j.match.deadline && <small>Due {j.match.deadline}</small>}
              {j.tracking.interview && (
                <small>Interview {clock(j.tracking.interview, s.settings.timezone)}</small>
              )}
              {j.tracking.follow_up && <small>Follow up {j.tracking.follow_up}</small>}
              {!j.match.closed && j.tracking.stage === "Discovered" && (
                <button className="outline" disabled={busy} onClick={() => save(j, "Saved")}>
                  Save
                </button>
              )}
              {!j.match.closed && ["Discovered", "Saved"].includes(j.tracking.stage) && (
                <button className="outline" disabled={busy} onClick={() => save(j, "Shortlisted")}>
                  Shortlist
                </button>
              )}
              <LinkOut url={j.url}>Source</LinkOut>
            </div>
            {selected === j.id && <JobDetails j={j} s={s} practice={view === 5} />}
          </article>
        ))}
        {rows.length > limit && (
          <button className="soft-add" onClick={() => more(limit + 15)}>
            More opportunities
          </button>
        )}
      </div>
    </Panel>
  );
}

function Chart({ title, counts }: { title: string; counts: Counts }) {
  const max = Math.max(1, ...Object.values(counts));
  return (
    <Panel title={title}>
      <div className="career-stack">
        {!Object.keys(counts).length && <Empty>No observations yet.</Empty>}
        {Object.entries(counts).map(([key, n]) => (
          <div key={key}>
            <span>
              {key} · {n}
            </span>
            <Bar value={(n * 100) / max} />
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Reports({ s }: { s: Summary }) {
  const { run, busy } = useCenter();
  return (
    <Panel title="Career reports" icon={ScrollText}>
      <div className="career-stack">
        <div className="filters">
          {["daily", "weekly"].map((period) => (
            <button
              className="outline"
              key={period}
              disabled={busy}
              onClick={() => run("/career/reports/" + period, "POST", {})}
            >
              Generate {period}
            </button>
          ))}
        </div>
        <p className="muted">
          Based on your tracked listings and synced boards only. Weekly figures cover seven days of
          observations.
        </p>
        {!s.reports.length && (
          <Empty>Generate a report here or enable automatic reports in Settings.</Empty>
        )}
        {s.reports.map((r, i) => (
          <details key={r.period + r.date} open={i === 0}>
            <summary>
              {r.period} · {r.since} to {r.date}
            </summary>
            <div className="career-stack">
              <p>
                {r.new} first seen · {r.total} tracked · {r.mail_count} career emails in the synced
                window
              </p>
              {r.previous !== undefined && (
                <p>
                  First seen in the preceding {r.period === "daily" ? "day" : "7 days"} · {r.previous}
                </p>
              )}
              {r.coverage && (
                <div>
                  {!r.coverage.length ? (
                    <p>No boards configured when this report was generated.</p>
                  ) : (
                    <>
                      <b>
                        {r.coverage.some((b) => b.error)
                          ? "Incomplete coverage · counts may include older listings"
                          : "Last board checks"}
                      </b>
                      {r.coverage.map((b) => (
                        <p key={b.board}>
                          {b.board} · {b.error || "Checked"}
                        </p>
                      ))}
                    </>
                  )}
                </div>
              )}
              <p>Employers with relevant roles · {pairs(r.companies)}</p>
              {!!r.mail_count && r.mail_categories && (
                <div>
                  <p>{pairs(r.mail_categories)}</p>
                  <More tab="inbox" text="Review in Inbox" />
                </div>
              )}
              <p>Frequent skills · {pairs(r.skills)}</p>
              <p>Application progress · {pairs(r.progress)}</p>
              <p>Learning priorities · {pairs(r.learn)}</p>
              {r.jobs.map((j) => (
                <div key={j.url}>
                  <LinkOut url={j.url}>
                    {j.title} · {j.company}
                  </LinkOut>
                  <small>
                    {j.best ? "Top recommendation · " : ""}
                    {j.score}/100 · {j.stage} · First seen {j.first} · Published{" "}
                    {j.published || "unknown"}
                  </small>
                  <p>
                    {j.deadline && "Deadline " + j.deadline}{" "}
                    {j.interview && "Interview " + clock(j.interview, s.settings.timezone)}{" "}
                    {j.follow_up && "Follow up " + j.follow_up}
                  </p>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </Panel>
  );
}

export default function Intelligence({ children }: { children: ReactNode }) {
  const [view, change] = useState(0),
    [filter, set] = useState(""),
    [revision, refresh] = useState(0);
  const { result: s, error } = useCareer<Summary>("", revision);
  function open(v: number, f = "") {
    change(v);
    set(f);
  }
  const a = s?.analytics;
  return (
    <div className="career career-stack">
      <div className="career-nav">
        {views.map(([k, Icon], i) => (
          <button key={k} onClick={() => open(i)} aria-pressed={view === i}>
            <Icon size={15} />
            {k}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="outline" onClick={() => refresh(revision + 1)}>
            Retry
          </button>
        </p>
      )}
      {!s && !error && <p role="status">Loading career profile…</p>}
      {s && a && (
        <>
          {view === 0 && (
            <>
              <Metrics s={s} open={open} />
              <div className="filters">
                <button className="outline" onClick={() => open(1, "Deadlines")}>
                  {a.deadlines.length} deadlines in 7 days
                </button>
                <More tab="settings" text="Career preferences" />
              </div>
            </>
          )}
          {view === 1 && <Boards s={s} />}
          {[1, 3, 4, 5].includes(view) && (
            <Listings key={view + filter} s={s} view={view} start={filter} />
          )}
          {view === 2 && <Resumes s={s} refresh={() => refresh(revision + 1)} />}
          {view === 6 && (
            <>
              <Panel title="Interview conversion">
                <p>
                  {a.interviews} of {a.applications} applications reached an interview or offer ·{" "}
                  {a.applications
                    ? Math.round((a.interviews * 100) / a.applications) + "%"
                    : "No applications yet"}
                </p>
              </Panel>
              <div className="split">
                <Chart title="Applications by month" counts={a.monthly} />
                <Chart title="Fit distribution" counts={a.bands} />
                <Chart title="Current stages" counts={a.stages} />
                <Chart title="Required skill gaps" counts={a.gaps} />
              </div>
            </>
          )}
          {view === 7 && <Reports s={s} />}
        </>
      )}
      {view === 0 && children}
    </div>
  );
}
