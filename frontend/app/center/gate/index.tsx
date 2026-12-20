"use client";
import { useEffect, useState, useCallback, type ReactNode } from "react";
import {
  BookOpen,
  Clock3,
  GraduationCap,
  CalendarDays,
  Timer,
  Library,
  ChartNoAxesCombined,
  NotebookPen,
  SlidersHorizontal,
  Target,
  Files,
} from "lucide-react";
import { request } from "../../api";
import { Panel, More, Status, Empty, Bar } from "../ui";
import { EventForm } from "../google";
import { useCenter, minutes, clock } from "../data";
import { type GateData, type Props, type Slot, show } from "./data";
import { Configure } from "./profile";
import { Exam, Results, StartSet } from "./exam";
import { Syllabus, Tutor, Bank, Library as Notes } from "./library";

const views = [
  ["Overview", GraduationCap],
  ["Syllabus", BookOpen],
  ["Planner", CalendarDays],
  ["Tutor", Library],
  ["Practice", Target],
  ["Past papers", Files],
  ["Mocks", Timer],
  ["Mistakes", NotebookPen],
  ["Analytics", ChartNoAxesCombined],
  ["Notes", BookOpen],
  ["Profile", SlidersHorizontal],
] as const;

function Planner({ g }: Props) {
  const { data, busy, run, edit } = useCenter();
  const [slots, set] = useState<Slot[]>(),
    [error, fail] = useState("");
  const [topic, focus] = useState(""),
    [subject, pick] = useState(""),
    [days, range] = useState("7");
  const list = slots ?? g.plan;
  const saved = data.study;
  return (
    <div className="career-stack">
      <Panel title="Adaptive schedule" action={<More tab="calendar" text="Calendar" />}>
        <div className="career-stack">
          <p>
            Based on your availability, logged minutes, weak concepts and review dates. Add a block to
            your private study log for reminders. Edit it there to move it or record completion.
          </p>
          <div className="filters">
            <select aria-label="Plan length" value={days} onChange={(e) => range(e.target.value)}>
              <option value="7">Next seven days</option>
              <option value="1">One day</option>
            </select>
            <select
              aria-label="Focus subject"
              value={subject}
              onChange={(e) => {
                pick(e.target.value);
                focus("");
              }}
            >
              <option value="">All subjects</option>
              {Array.from(new Set(g.items.map((t) => t.subject))).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select aria-label="Focus topic" value={topic} onChange={(e) => focus(e.target.value)}>
              <option value="">Adaptive mix</option>
              {g.items
                .filter((t) => !subject || subject === t.subject)
                .map((t) => (
                  <option key={t.topic}>{t.topic}</option>
                ))}
            </select>
            <button
              className="primary"
              onClick={async () => {
                try {
                  set(
                    await request<Slot[]>("/gate/planner", "POST", {
                      topic: topic || null,
                      subject: subject || null,
                      days: Number(days),
                    }),
                  );
                  fail("");
                } catch (e) {
                  fail((e as Error).message);
                }
              }}
            >
              Build plan
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {!list.length && (
            <Empty>
              No open blocks. Check your study days, start date, existing sessions and syllabus.
            </Empty>
          )}
          {list.map((slot, i) => (
            <div className="record" key={i}>
              <span className="grow">
                <b>{slot.title}</b>
                <small>
                  {slot.day} · {slot.subject} · {slot.minutes} min
                </small>
              </span>
              {saved.some(
                (s) => s.day === slot.day && s.title === slot.title && s.subject === slot.subject,
              ) ? (
                <Status>Added</Status>
              ) : (
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => run("/dashboard/study", "POST", slot)}
                >
                  Add block
                </button>
              )}
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Scheduled and completed">
        <div className="career-stack">
          {saved.map((s) => (
            <button key={s.id} className="record" onClick={() => edit({ section: "study", item: s })}>
              <span className="grow">
                {s.title}
                <small>
                  {s.day} · {s.subject}
                </small>
              </span>
              <Status>{s.completed ? "Complete" : "Pending"}</Status>
            </button>
          ))}
          {!saved.length && <Empty>Add a study block to get started.</Empty>}
          {data.google.connected ? (
            <details>
              <summary>Prepare a Google Calendar review</summary>
              <EventForm />
            </details>
          ) : (
            <More tab="settings" text="Connect Google for optional calendar reviews" />
          )}
        </div>
      </Panel>
    </div>
  );
}

function Overview({ g, go }: Props & { go: (i: number) => void }) {
  const { data } = useCenter();
  const p = g.profile;
  const done = g.items.filter((t) => t.completed).length;
  const due = g.items.filter((t) => t.next && t.next <= g.today);
  const weak = g.items.filter((t) => t.priority >= 3);
  const days = p.exam ? Math.ceil((Date.parse(p.exam) - Date.parse(g.today)) / 86400000) : null;
  return (
    <>
      <div className="gate-hero">
        <div>
          <small>
            GATE / {p.paper} · {p.year}
          </small>
          <h2>{p.discipline}</h2>
          <p>
            {days === null
              ? "Exam date unset"
              : days < 0
                ? "Exam date passed"
                : days === 0
                  ? "Exam day"
                  : days + " days until your exam"}{" "}
            · {g.streak} day streak · {minutes(data, g.today)} / {p.hours * 60} min today
          </p>
          <div className="filters">
            <button className="primary" onClick={() => go(4)}>
              Build practice set
            </button>
            <button className="outline" onClick={() => go(2)}>
              Study plan
            </button>
          </div>
        </div>
        <div className="gate-meter">
          <strong>{g.items.length ? Math.round((100 * done) / g.items.length) + "%" : "—"}</strong>
          <small>
            {done} of {g.items.length} mapped topics
          </small>
          <Bar value={(100 * done) / Math.max(1, g.items.length)} />
        </div>
      </div>
      <div className="career-metrics">
        {(
          [
            ["Weak or due", weak.length, 1],
            ["Daily recalls", due.length + " / " + p.revision_target, 1],
            ["Mistakes", g.mistakes.length, 7],
            ["Mock tests", g.history.filter((e) => e.mode !== "Practice").length, 8],
            ["Accuracy", g.summary.accuracy == null ? "—" : g.summary.accuracy + "%", 8],
            ["Questions", g.summary.attempted, 8],
          ] as const
        ).map(([title, n, v]) => (
          <button key={title} onClick={() => go(v)}>
            <span>{title}</span>
            <b>{n}</b>
          </button>
        ))}
      </div>
      <div className="split">
        <Panel title="Recommended next" icon={Target}>
          <div className="career-stack">
            {g.items.slice(0, 3).map((t) => (
              <div key={t.topic}>
                <b>{t.topic}</b>
                <p>
                  {t.signals.join(" · ")} {t.action}
                </p>
              </div>
            ))}
            {!g.items.length && <Empty>Import your syllabus to get recommendations.</Empty>}
          </div>
        </Panel>
        <Panel title="Upcoming recall" icon={Clock3}>
          {g.items
            .filter((t) => t.next)
            .sort((a, b) => String(a.next).localeCompare(String(b.next)))
            .slice(0, 5)
            .map((t) => (
              <button key={t.topic} className="record" onClick={() => go(1)}>
                <span className="grow">{t.topic}</span>
                <Status>{t.next}</Status>
              </button>
            ))}
          {!g.items.some((t) => t.next) && (
            <Empty>Submit practice or rate recall to schedule reviews.</Empty>
          )}
          {g.history[0] && (
            <p>
              Last set · {g.history[0].score}/{g.history[0].maximum} · {show(g.history[0])}
            </p>
          )}
        </Panel>
      </div>
      <Panel title="GATE mail · verify independently" action={<More tab="inbox" text="Inbox" />}>
        <div className="career-stack">
          {g.inbox.map((m, i) => (
            <div key={i}>
              <b>{m.subject}</b>
              <p>
                {m.sender} · Dates mentioned · {m.fields.mentioned_dates || "None extracted"}
              </p>
            </div>
          ))}
          {!g.inbox.length && (
            <p>
              {data.google.connected
                ? "No matching mail in the current cache."
                : "Google disconnected. Connect it in Settings to review relevant mail."}
            </p>
          )}
          <p>Email cannot change your exam date or calendar.</p>
        </div>
      </Panel>
    </>
  );
}

function Analytics({ g, open }: Props & { open: (s: string) => void }) {
  const { busy, run } = useCenter();
  return (
    <div className="career-stack">
      <Panel title="Performance over time">
        <div className="career-stack">
          <p>
            Targets · {g.profile.target_marks ?? "—"}/100 marks · {g.profile.target_score ?? "—"}/1000
            score. Practice cannot predict an official rank or score.
          </p>
          {g.history.map((s) => (
            <button className="record" key={s.id} onClick={() => open(s.id)}>
              <span className="grow">
                {s.day} · {s.mode} · {s.score}/{s.maximum}
                <small>
                  {show(s)} · {s.average} seconds per item
                </small>
              </span>
              <Status>Review</Status>
            </button>
          ))}
          {!g.history.length && <Empty>Complete a test to see your results.</Empty>}
          <Results stats={g.subjects} />
          {g.items
            .filter((t) => t.reviews)
            .map((t) => (
              <div key={t.topic}>
                <b>{t.topic}</b>
                <p>
                  Successful recall · {t.recalls}/{t.reviews} · {t.stats.average} s/item ·{" "}
                  {t.signals.join(" · ")}
                </p>
                <Bar value={(100 * (t.recalls || 0)) / (t.reviews || 1)} />
              </div>
            ))}
        </div>
      </Panel>
      <Panel title="Preparation reports">
        <div className="career-stack">
          <div className="filters">
            {["daily", "weekly"].map((period) => (
              <button
                className="outline"
                key={period}
                disabled={busy}
                onClick={() => run("/gate/reports/" + period, "POST", {})}
              >
                Generate {period} report
              </button>
            ))}
          </div>
          <p>
            {g.next_run ? "Next run · " + clock(g.next_run, g.timezone) : "Automatic reporting paused"} ·
            Study minutes include the shared study log.
          </p>
          {g.reports.map((r) => (
            <div key={r.title}>
              <b>{r.title}</b>
              <p>{r.body}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function GateStudio({ children }: { children: ReactNode }) {
  const { data } = useCenter();
  const [g, set] = useState<GateData>(),
    [error, fail] = useState(""),
    [rev, bump] = useState(0),
    [view, go] = useState(0),
    [test, open] = useState("");
  const refresh = useCallback(() => bump((r) => r + 1), []);
  useEffect(() => {
    let active = true;
    request<GateData>("/gate")
      .then((result) => {
        if (active) {
          set(result);
          fail("");
        }
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [data, rev]);
  const active = test || g?.running;
  return (
    <div className="career career-stack gate">
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="outline" onClick={refresh}>
            Retry
          </button>
        </p>
      )}
      {!g && !error && <p>Loading GATE…</p>}
      {g && !g.profile && (
        <>
          <div className="gate-hero">
            <div>
              <small>PERSONAL STUDY PLAN</small>
              <h2>Prepare for your paper</h2>
              <p>Choose an exam profile to unlock the syllabus, practice sets and timed mocks.</p>
            </div>
            <button className="primary" onClick={() => go(view === 10 ? 0 : 10)}>
              {view === 10 ? "Show study log" : "Set up GATE"}
            </button>
          </div>
          {view === 10 && <Configure base={g} done={() => go(0)} />}
        </>
      )}
      {g?.profile && (
        <div key={g.id} className="career-stack">
          {active ? (
            <Exam
              key={active}
              g={g}
              id={active}
              close={() => {
                open("");
                refresh();
                go(8);
              }}
              refresh={() => {
                open(active);
                refresh();
              }}
            />
          ) : (
            <>
              <div className="career-nav">
                {views.map(([label, Icon], i) => (
                  <button key={label} aria-pressed={i === view} onClick={() => go(i)}>
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
              {view === 0 && <Overview g={g} go={go} />}
              {view === 1 && <Syllabus g={g} />}
              {view === 2 && <Planner g={g} />}
              {view === 3 && <Tutor g={g} />}
              {(view === 4 || view === 6) && (
                <StartSet key={view} g={g} open={open} refresh={refresh} mock={view === 6} />
              )}
              {(view === 5 || view === 7) && <Bank key={view} g={g} errors={view === 7} />}
              {view === 8 && <Analytics g={g} open={open} />}
              {view === 9 && <Notes g={g} refresh={refresh} />}
              {view === 10 && <Configure base={g} initial={g.profile} done={() => go(0)} />}
            </>
          )}
        </div>
      )}
      {view === 0 && !active && children}
    </div>
  );
}
