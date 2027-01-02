import { useState, type FormEvent } from "react";
import { ArrowLeft, CalendarPlus, CheckCircle2, Circle, Clock3, Pencil, Plus } from "lucide-react";
import { dayOffset, pretty, useCenter, type Entry } from "../data";
import { LinkOut, More } from "../ui";
import { sources, type Exam } from "./catalog";
import { Pdf, Practice } from "./practice";
import { sample } from "./papers";
import { Roadmap } from "./roadmap";
import { SaveSyllabus, Syllabus } from "./syllabus";

export const prefix = "Exam · ";
function schedule(start: string, length: number, topics: string[]) {
  if (!start || !topics.length) return [];
  return Array.from({ length }, (_, i) => {
    const day = dayOffset(start, i);
    if (i === length - 1)
      return { day, kind: "Revision", title: "Correct mistakes and retry missed questions" };
    if (i === length - 2) return { day, kind: "Mock", title: "Timed practice across selected topics" };
    const topic = topics[i % topics.length];
    if (i >= topics.length) return { day, kind: "Revision", title: "Recall and practise · " + topic };
    return { day, kind: "Topic", title: topic };
  });
}

export type Revision = { subject: string; slots: Entry[]; keepTopics: boolean };
type PlanProps = {
  revision: Revision | null;
  changeCourse: () => void;
  showTests: () => void;
  exam: Exam | null;
  scope: string;
  initialName: string;
  back: () => void;
  saved: (name: string) => void;
};
export function Planner({
  revision,
  changeCourse,
  exam,
  scope,
  initialName,
  back,
  saved,
  showTests,
}: PlanProps) {
  const [view, setView] = useState("Syllabus");
  const { data, user, busy, run, go } = useCenter();
  const [name, setName] = useState(initialName);
  const prior = revision?.slots[0];
  const original = revision?.keepTopics
    ? revision.slots.filter((s) => s.kind === "Topic" || s.kind === "Study").map((s) => s.title)
    : [];
  const [topics, setTopics] = useState(
    original.length ? original.join(", ") : (exam?.topics.join(", ") ?? ""),
  );
  const [start, setStart] = useState(prior && prior.day > data.today ? prior.day : data.today);
  const count = exam?.topics.length ?? 0;
  const [length, setLength] = useState(
    revision?.keepTopics
      ? Math.max(3, revision.slots.length, Math.min(14, original.length + 2))
      : count > 8
        ? 14
        : count > 5
          ? 10
          : 7,
  );
  const [minutes, setMinutes] = useState(
    prior && prior.minutes >= 5 && prior.minutes <= 240 ? prior.minutes : 45,
  );
  const [failed, setFailed] = useState(false);
  const examName = name.trim().replace(/\s+/g, " ");
  const list = [
    ...new Set(
      topics
        .split(/[,\n]/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
  const limit = length - 2;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(start) && start >= data.today && start <= "9999-12-17";
  const preview = schedule(validDate ? start : "", length, list);
  const subject = prefix + examName;
  const overlap = data.study.some(
    (s) =>
      !revision?.slots.some((old) => old.id === s.id) &&
      !s.test_time &&
      s.subject === subject &&
      preview.some((p) => p.day === s.day),
  );
  const problem = !validDate
    ? "Choose today or a later start date."
    : list.length > limit
      ? "Choose up to " +
        limit +
        (limit === 1 ? " topic" : " topics") +
        " or extend the plan. Two days are reserved for practice and review."
      : list.some((t) => t.length > 120)
        ? "Keep each topic within 120 characters."
        : overlap
          ? "This exam already has a session on one of these days. Change the start date or open My plans."
          : "";
  const allowed = user.role === "owner" && !problem && !!examName && !!preview.length;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!allowed || busy) return;
    setFailed(false);
    const replacement = revision
      ? {
          subject: revision.subject,
          slots: revision.slots.map(({ id, title, minutes, kind, day }) => ({
            id,
            title,
            minutes,
            kind,
            day,
          })),
        }
      : undefined;
    if (
      await run("/dashboard/exam-plans", "POST", {
        exam: examName,
        minutes,
        sessions: preview,
        revision: replacement,
      })
    )
      saved(subject);
    else setFailed(true);
  }
  const specialist = exam?.personal
    ? null
    : exam?.name === "GATE" || exam?.institution === "GATE"
      ? "gate"
      : exam?.name === "RBI Grade B"
        ? "rbi"
        : null;
  return (
    <div className="stack">
      <div className="eh-line">
        <button className="more" onClick={back}>
          <ArrowLeft size={16} /> {exam?.personal ? "My syllabi" : "All exams"}
        </button>
        <button className="outline" onClick={changeCourse}>
          Change course
        </button>
        {specialist && (
          <button className="outline" onClick={() => go(specialist)}>
            Open {specialist === "gate" ? "GATE Preparation" : "RBI Intelligence"}
          </button>
        )}
      </div>
      {(exam || examName) && (
        <div className="studio-bar">
          <div className="eh-picks">
            {["Syllabus", "Roadmap", "Practice"].map((tab) => (
              <button key={tab} type="button" aria-pressed={view === tab} onClick={() => setView(tab)}>
                {tab}
              </button>
            ))}
          </div>
          {exam && view !== "Practice" && <Pdf exam={exam.name} paper={sample(exam)} />}
        </div>
      )}
      {view === "Practice" ? (
        <Practice
          name={examName}
          exam={
            exam ?? {
              name: examName,
              topics: list,
              stage: "Personal",
              field: "Custom",
              aliases: "",
              personal: true,
            }
          }
          showTests={showTests}
        />
      ) : (
        <>
          {view === "Roadmap" ? (
            <Roadmap
              exam={exam}
              title={examName}
              topics={list}
              minutes={minutes}
              length={length}
              practice={() => setView("Practice")}
            />
          ) : (
            exam && <Syllabus exam={exam} topics={list} setTopics={setTopics} />
          )}
          <form className="eh-builder" onSubmit={submit}>
            <section className="box">
              <div className="eyebrow">
                {exam?.field ?? "Custom exam"} {exam?.region && " · " + exam.region}
              </div>
              <h2>{exam?.name ?? "Create your own plan"}</h2>
              <p className="muted">
                These are suggested topics. Check the current notice for your paper, board or institution
                before saving.
              </p>
              {exam?.source && <LinkOut url={sources[exam.source]}>{exam.source}</LinkOut>}
              {!exam?.personal && exam?.name === "NEET UG" && (
                <p>
                  Preparing for AIIMS MBBS? Use NEET UG.{" "}
                  <LinkOut url="https://mcc.nic.in/about-department/">MCC counselling</LinkOut>
                </p>
              )}
              <fieldset disabled={busy} className="eh-fields">
                <label>
                  Exam name
                  <input
                    required
                    maxLength={72}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Class 10 · Bihar Board"
                  />
                </label>
                <label>
                  Topics in priority order
                  <textarea
                    rows={4}
                    required
                    maxLength={3000}
                    value={topics}
                    onChange={(e) => setTopics(e.target.value)}
                    placeholder="Algebra, triangles, probability"
                  />
                </label>
                <small>Separate topics with commas or line breaks. Start with the hardest one.</small>
                <SaveSyllabus exam={exam} scope={scope} name={examName} topics={list} />
                <label>
                  First study day
                  <input
                    type="date"
                    required
                    min={data.today}
                    max="9999-12-17"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <div className="eh-pair">
                  <label>
                    Duration
                    <select value={length} onChange={(e) => setLength(Number(e.target.value))}>
                      {Array.from({ length: 12 }, (_, i) => i + 3).map((n) => (
                        <option key={n} value={n}>
                          {n} days
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Daily time
                    <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                      {[...new Set([15, 30, 45, 60, 90, 120, 180, 240, minutes])]
                        .sort((a, b) => a - b)
                        .map((n) => (
                          <option key={n} value={n}>
                            {n} min
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              </fieldset>
            </section>
            <section className="box">
              <div className="eyebrow">Plan preview</div>
              <h2>
                {length} days · {minutes * length} minutes
              </h2>
              {problem && (
                <p role="alert" className="eh-alert">
                  {problem}
                </p>
              )}
              {!list.length && <p className="muted">Add a topic to preview the study calendar.</p>}
              {!problem && (
                <ol>
                  {preview.map((s) => (
                    <li className="eh-slot" key={s.day}>
                      <time dateTime={s.day}>{pretty(s.day)}</time>
                      <span>
                        <small>{s.kind}</small>
                        {s.title}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {revision && (
                <div className="eh-alert">
                  <strong>
                    Replace {revision.slots.length} unfinished sessions from{" "}
                    {revision.subject.slice(prefix.length)}
                  </strong>
                  <details>
                    <summary>Review sessions to replace</summary>
                    {revision.slots.map((s) => (
                      <p key={s.id}>
                        {pretty(s.day)} · {s.title}
                      </p>
                    ))}
                  </details>
                  <label>
                    <input
                      type="checkbox"
                      required
                      key={JSON.stringify([examName, topics, start, length, minutes])}
                    />{" "}
                    Confirm replacement of these sessions
                  </label>
                  <p>Completed work, scored entries, scheduled tests and personal syllabi stay in place.</p>
                </div>
              )}
              {failed && (
                <p role="alert" className="eh-alert">
                  Could not confirm the save. Check My plans before trying again.
                </p>
              )}
              <button disabled={!allowed || busy} type="submit" className="primary">
                <CalendarPlus size={17} />
                {busy ? "Saving…" : revision ? "Replace study sessions" : "Save to study calendar"}
              </button>
              <small>
                {user.role !== "owner"
                  ? "This account is read-only."
                  : "Saved in NEXUS only. No external calendar events are created."}
              </small>
            </section>
          </form>
        </>
      )}
    </div>
  );
}

export function MyPlans({
  subjects,
  chosen,
  choose,
  explore,
  revise,
}: {
  revise: (revision: Revision) => void;
  subjects: string[];
  chosen: string;
  choose: (name: string) => void;
  explore: () => void;
}) {
  const { data, user, edit } = useCenter();
  const latest = data.study.find((s) => s.subject.startsWith(prefix) && !s.completed && !s.test_time);
  const current = subjects.includes(chosen) ? chosen : (latest?.subject ?? subjects[0]);
  if (!current)
    return (
      <section className="box eh-blank">
        <h2>Your first study plan</h2>
        <p>Choose an exam, adjust your topics and save a schedule to track each session here.</p>
        <button className="primary" onClick={explore}>
          Explore exams
        </button>
      </section>
    );
  const sessions = data.study.filter((s) => s.subject === current).sort((a, b) => a.day.localeCompare(b.day));
  const editable = sessions.filter((s) => !s.completed && !s.test_time && !s.questions).slice(0, 14);
  const done = sessions.filter((s) => s.completed);
  const total = (key: "correct" | "questions" | "minutes") => done.reduce((n, s) => n + s[key], 0);
  const attempts = total("questions");
  const next = sessions.find((s) => !s.completed);
  const weak = done.filter((s) => s.questions > 0 && s.correct / s.questions < 0.6);
  const editEntry = (item: Entry) => edit({ section: "study", item });
  return (
    <section className="box eh-log">
      <div className="eh-line">
        <label>
          My exam
          <select value={current} onChange={(e) => choose(e.target.value)}>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s.slice(prefix.length)}
              </option>
            ))}
          </select>
        </label>
        <More tab="calendar" text="Open calendar" />
      </div>
      <h2>{current.slice(prefix.length)}</h2>
      <div className="eh-line">
        <button
          className="outline"
          onClick={() => revise({ subject: current, slots: editable, keepTopics: false })}
        >
          Change course
        </button>
        <button
          className="outline"
          onClick={() => revise({ subject: current, slots: editable, keepTopics: true })}
        >
          Edit curriculum
        </button>
      </div>
      <small>
        {editable.length
          ? "Review and replace up to 14 unfinished sessions at a time. Completed sessions and tests stay here."
          : "Start a new study block without changing your history."}
      </small>
      <div className="eh-stats">
        <span>
          <b>
            {done.length} / {sessions.length}
          </b>
          Sessions completed
        </span>
        <span>
          <b>{total("minutes")}</b>Minutes studied
        </span>
        <span>
          <b>{attempts ? Math.round((100 * total("correct")) / attempts) + "%" : "—"}</b>Recorded accuracy
        </span>
      </div>
      <p className="muted">
        {next ? "Up next · " + next.title + " · " + pretty(next.day) : "All sessions completed."}
      </p>
      {weak.length > 0 && (
        <p className="eh-alert">Review below 60% · {weak.map((s) => s.title).join(", ")}</p>
      )}
      <div className="eh-line">
        <h3>Study log</h3>
        <button
          className="outline"
          disabled={user.role !== "owner"}
          onClick={() =>
            edit({ section: "study", defaults: { subject: current, kind: "Study", minutes: "30" } })
          }
        >
          <Plus size={16} />
          Add session
        </button>
      </div>
      <small>
        Open a session to change the date, log a score or mark it complete. Changing its subject moves it out
        of this plan.
      </small>
      {sessions.map((s) => (
        <button className="eh-slot" key={s.id} onClick={() => editEntry(s)} disabled={user.role !== "owner"}>
          {s.completed ? (
            <CheckCircle2 aria-label="Completed" />
          ) : s.day < data.today ? (
            <Clock3 aria-label="Overdue" />
          ) : (
            <Circle aria-label="Planned" />
          )}
          <span>
            <small>
              {pretty(s.day, { day: "numeric", month: "short", year: "numeric" })} · {s.kind} · {s.minutes}{" "}
              min {s.questions > 0 && " · " + s.correct + "/" + s.questions}
            </small>
            {s.title}
          </span>
          <Pencil size={15} />
        </button>
      ))}
    </section>
  );
}
