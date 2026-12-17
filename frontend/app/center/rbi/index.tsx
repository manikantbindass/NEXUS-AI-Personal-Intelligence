"use client";
import { useState, useEffect } from "react";
import {
  Landmark,
  BookOpen,
  ChartSpline,
  Globe2,
  Newspaper,
  FileText,
  GraduationCap,
  Radio,
  Library,
  WalletCards,
} from "lucide-react";
import { request } from "../../api";
import { Panel, More, Status, Empty } from "../ui";
import { useCenter, matches } from "../data";
import { Importer, Settings } from "./settings";
import { Chart, Document, Reports } from "./research";
import { Study } from "./practice";
import type { Snapshot, Props } from "./types";

const views = [
  ["Overview", Landmark],
  ["RBI monitor", Radio],
  ["Monetary policy", ChartSpline],
  ["Banking", Landmark],
  ["Economy", Newspaper],
  ["Global finance", Globe2],
  ["Fintech", WalletCards],
  ["Grade B", GraduationCap],
  ["Library", Library],
  ["Briefings", FileText],
  ["Sources", BookOpen],
] as const;

function Reader({ s, view, go }: Props & { view: number; go: (n: number) => void }) {
  const { busy, run, search, data } = useCenter();
  const [q, find] = useState(""),
    [topic, set] = useState(""),
    [history, all] = useState(false),
    [limit, more] = useState(15);
  const label = views[view][0],
    overview = view === 0,
    library = view === 8;
  const list = s.items.filter(
    (x) =>
      (history || x.current) &&
      (!topic || topic === x.topic) &&
      (overview ||
        library ||
        (view === 1
          ? /^(RBI|Reserve Bank of India)$/i.test(x.institution)
          : x.topic === label ||
            (view === 4 && x.topic === "Government") ||
            (view === 3 && x.topic === "Regulation"))) &&
      [search, q].every((k) =>
        matches(
          k,
          x.title,
          x.institution,
          x.summary,
          x.tags,
          x.identifier,
          x.topic,
          x.category,
          x.published || "",
          x.reference,
          x.department,
        ),
      ),
  );
  const charts = s.series.filter((g) =>
    view === 2
      ? ["Decision", "Annual"].includes(g.frequency) && g.institution === "RBI"
      : view === 5
        ? ["IMF", "World Bank"].includes(g.institution)
        : view === 4
          ? g.frequency !== "Decision"
          : view === 3
            ? ["Gross NPA ratio", "Deposit growth", "Credit growth", "CRR", "SLR"].includes(g.name)
            : overview &&
              ["Repo", "CPI inflation", "GDP growth"].includes(g.name) &&
              g.institution === "RBI",
  );
  if (overview) charts.sort((a, b) => Number(b.name === "Repo") - Number(a.name === "Repo"));
  const current = s.items.filter((x) => x.current);
  const today = current.filter((x) => x.published === s.today);
  return (
    <div className="career-stack">
      {overview && (
        <>
          <div className="fi-header">
            <div>
              <small>RBI GRADE B · {s.today}</small>
              <h2>Financial briefing</h2>
              <p>
                {today.length} published today in your library · {current.length} current records ·{" "}
                {s.alerts.length} {s.alerts.length === 1 ? "alert" : "alerts"}
              </p>
              <div className="filters">
                {!current.some((x) => x.provider === "archive") && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => run("/rbi/archive", "POST", {})}
                  >
                    Load reviewed publications
                  </button>
                )}
                <button className={current.length ? "primary" : "outline"} onClick={() => go(10)}>
                  Manage sources
                </button>
                <button className="outline" onClick={() => go(9)}>
                  Research a question
                </button>
              </div>
            </div>
            <div className="fi-emblem">
              <Landmark size={58} strokeWidth={1.15} />
            </div>
          </div>
          <p>
            Figures reflect saved publications. Check for amendments at the source. FY uses the ending
            year. Changes in rates are in percentage points. Research and education only.
          </p>
          {!current.length && (
            <Panel title="Start with a source">
              <p>
                Load dated RBI, Budget, Survey and IMF summaries checked on {s.reviewed}, or check a
                publisher in Sources. All scheduled reads are off by default. Your existing references
                remain below.
              </p>
            </Panel>
          )}
        </>
      )}
      {overview && current.length > 0 && (
        <div className="filters">
          {(
            [
              ["RBI monitor", 1],
              ["Banking", 3],
              ["Economy", 4],
              ["Global finance", 5],
            ] as const
          ).map(([title, n]) => {
            const items = current.filter((x) =>
              n === 1
                ? x.institution === "RBI"
                : x.topic === title ||
                  (n === 3 && x.topic === "Regulation") ||
                  (n === 4 && x.topic === "Government"),
            );
            return (
              <button className="outline" key={n} onClick={() => go(n)}>
                {title} · {items.length}
              </button>
            );
          })}
        </div>
      )}
      {charts.length > 0 && (
        <div className="fi-charts">
          {charts.map((g, i) => (
            <Chart group={g} key={i} />
          ))}
        </div>
      )}
      {overview && (
        <div className="split">
          <Panel
            title="Alerts and dates"
            action={
              <button className="more" onClick={() => go(10)}>
                Preferences
              </button>
            }
          >
            <div className="career-stack">
              {s.alerts.slice(0, 8).map((a) => (
                <button className="record" key={a.id} onClick={() => find(a.title)}>
                  <span className="grow">
                    {a.title}
                    <small>
                      {a.reason} · {a.origin}
                    </small>
                  </span>
                </button>
              ))}
              {!s.alerts.length && <Empty>No priority items in the selected alert window.</Empty>}
              <p>
                The bell counts enabled topics, upcoming dates, publication priorities and revised
                records. Discovery alone does not count as publication.
              </p>
            </div>
          </Panel>
          <Panel
            title="Grade B focus"
            action={
              <button className="more" onClick={() => go(7)}>
                Practice
              </button>
            }
          >
            <div className="career-stack">
              <p>
                {s.exercises.filter((e) => !e.finished).length} exercises ready ·{" "}
                {s.exercises.filter((e) => e.outcome === "Incorrect").length} errors to review
              </p>
              {current.slice(0, 2).map((x) => (
                <div key={x.id}>
                  <b>{s.guide[x.topic][0]}</b>
                  <p>{x.title}</p>
                </div>
              ))}
              <div>
                <b>Gmail leads · unverified</b>
                {s.mail.map((m, i) => (
                  <p key={i}>
                    {m.subject} · {m.sender}
                  </p>
                ))}
                {!s.mail.length && (
                  <p>
                    {data.google.connected
                      ? "No banking leads in the recent cache."
                      : "Google disconnected."}
                  </p>
                )}
                <More tab="inbox" text="Review in Inbox" />
              </div>
            </div>
          </Panel>
        </div>
      )}
      {library && <Importer s={s} />}
      <Panel
        title={overview ? "Recent publications" : library ? "Publication library" : label}
        action={<Status>{list.length} records</Status>}
      >
        <div className="career-stack">
          <div className="filters">
            <input
              type="search"
              value={q}
              onChange={(e) => find(e.target.value)}
              aria-label="Find a publication"
              placeholder="Search title, institution, date or tag"
            />
            {(overview || library || view === 1) && (
              <select aria-label="Publication topic" value={topic} onChange={(e) => set(e.target.value)}>
                <option value="">All topics</option>
                {s.topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            )}
            <label className="toggle-field">
              <input type="checkbox" checked={history} onChange={(e) => all(e.target.checked)} />
              Include older versions
            </label>
          </div>
          {!list.length && (
            <Empty>No matching evidence. Check Sources or add a dated publication in Library.</Empty>
          )}
          {list.slice(0, limit).map((x) => (
            <Document key={x.id} s={s} x={x} study={() => go(7)} />
          ))}
          {list.length > limit && (
            <button className="outline" onClick={() => more(limit + 15)}>
              More records
            </button>
          )}
        </div>
      </Panel>
    </div>
  );
}

export default function Intelligence() {
  const { data } = useCenter();
  const [s, set] = useState<Snapshot>(),
    [view, go] = useState(0),
    [revision, bump] = useState(0),
    [err, fail] = useState("");
  useEffect(() => {
    let live = true;
    request<Snapshot>("/rbi")
      .then((v) => {
        if (live) {
          set(v);
          fail("");
        }
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [data, revision]);
  const refresh = () => bump((i) => i + 1);
  return (
    <div className="career career-stack finance">
      {err && (
        <p role="alert">
          {err}{" "}
          <button className="outline" onClick={refresh}>
            Retry
          </button>
        </p>
      )}
      {!s && !err && <p>Loading publications…</p>}
      {s && (
        <>
          <div className="career-nav">
            {views.map(([name, Icon], i) => (
              <button key={name} aria-pressed={view === i} onClick={() => go(i)}>
                <Icon size={15} />
                {name}
              </button>
            ))}
          </div>
          {view === 10 ? (
            <Settings s={s} />
          ) : view === 9 ? (
            <Reports s={s} refresh={refresh} />
          ) : view === 7 ? (
            <Study s={s} />
          ) : (
            <Reader key={view} s={s} view={view} go={go} />
          )}
        </>
      )}
    </div>
  );
}
