import { useEffect, useRef, useState } from "react";
import {
  AlarmClock,
  BookOpenCheck,
  CalendarPlus,
  Check,
  Download,
  FileText,
  ListChecks,
  RotateCcw,
  Timer,
  UploadCloud,
  X,
} from "lucide-react";
import { request } from "../../api";
import { useCenter, pretty, type Entry } from "../data";
import { download, extract, fromNotes, modes, type Mode } from "./materials";
import { sample, type Paper, type Question } from "./papers";
import type { Exam } from "./catalog";

const message = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");
type Attempt = { paper: Paper; answers: string[] | null };
const path = "/dashboard/tests";
const objective = (q: Question) => q.kind !== "Short" && q.kind !== "Descriptive";
function match(q: Question, s: string) {
  if (q.kind === "Numerical")
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s.trim()) && Number(s) === Number(q.key);
  return q.key === s;
}
function answer(q: Question, s: string) {
  if (!s) return "Skipped";
  return q.options.length ? [...s].map((a) => a + ". " + q.options["ABCD".indexOf(a)]).join(" · ") : s;
}
export function Pdf({ exam, paper, solutions = false }: { exam: string; paper: Paper; solutions?: boolean }) {
  const { user } = useCenter();
  const [state, set] = useState("");
  if (user.role !== "owner") return null;
  return (
    <>
      <button
        type="button"
        className="outline"
        disabled={!exam || state === "Preparing…"}
        onClick={async () => {
          set("Preparing…");
          try {
            await download(exam, paper, solutions);
            set("");
          } catch (e) {
            set(message(e));
          }
        }}
      >
        <Download size={16} />
        {state === "Preparing…" ? state : solutions ? "PDF with answers" : "Sample paper PDF"}
      </button>
      {state && state !== "Preparing…" && <small role="alert">{state}</small>}
    </>
  );
}

function Test({
  paper,
  exam,
  minutes,
  close,
  item,
  previous,
}: {
  paper: Paper;
  exam: string;
  minutes: number;
  close: () => void;
  item?: Entry;
  previous?: string[] | null;
}) {
  const { run, busy } = useCenter();
  const [answers, setAnswers] = useState<string[]>(() => previous ?? paper.questions.map(() => ""));
  const [done, finish] = useState(Boolean(previous));
  const [error, setError] = useState(false);
  const [flags, flag] = useState<number[]>([]);
  const [deadline] = useState(() => Date.now() + minutes * 60000);
  const [left, setLeft] = useState(minutes * 60);
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (done) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [done, deadline]);
  const correct = paper.questions.filter((q, i) => objective(q) && match(q, answers[i])).length;
  const total = paper.questions.filter(objective).length;
  const count = answers.filter((a) => a.trim()).length;
  function update(i: number, value: string) {
    setAnswers((old) => old.map((s, k) => (k === i ? value : s)));
  }
  async function submit() {
    if (busy || done) return;
    if (item && !(await run(path + "/" + item.id + "/submit", "POST", { answers }))) {
      setError(true);
      return;
    }
    finish(true);
    setError(false);
    top.current?.scrollIntoView({ block: "center" });
  }
  return (
    <section className="paper stack">
      <div className="eh-line">
        <h2 ref={top}>
          {done ? "Review" : "Practice"} · {exam}
        </h2>
        <button className="outline" disabled={busy} onClick={close}>
          {done ? "Close review" : "Exit practice"}
        </button>
      </div>
      {!done ? (
        <>
          <div className="test-meter">
            <span>
              <Timer size={17} />
              {left ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : "Time to review"}
            </span>
            <progress max={answers.length} value={count} />
            <span>
              {count} / {answers.length} answered
            </span>
          </div>
          <small>
            Use the timer as a guide. Submit when ready. Unsubmitted answers are lost on exit.{" "}
            {item ? "One submission per scheduled test." : "This quick attempt stays on this page."}
          </small>
        </>
      ) : (
        <div className="test-score">
          <strong>{total ? correct + " / " + total + " objective answers correct" : "Written review"}</strong>
          <p>
            {answers.length - count} skipped · {!previous && flags.length + " flagged · "}
            {answers.length - total} written responses to self-review
          </p>
          <small>
            One point per exact objective answer. Skips count as misses. No negative or partial marks. Written
            work is self-reviewed.
          </small>
          {paper.questions.some((q, i) => objective(q) && !match(q, answers[i])) && (
            <p>
              Revise next ·{" "}
              {Array.from(
                new Set(
                  paper.questions.filter((q, i) => objective(q) && !match(q, answers[i])).map((q) => q.topic),
                ),
              ).join(" · ")}
            </p>
          )}
          <Pdf exam={exam} paper={paper} solutions />
        </div>
      )}
      {paper.questions.map((q, i) => {
        const s = answers[i];
        const multi = q.kind === "Multiple";
        const marked = flags.includes(i);
        return (
          <section key={i} className="box question">
            <div className="eh-line">
              <span className="eyebrow">
                {String(i + 1).padStart(2, "0")} · {q.kind} · {q.topic}
              </span>
              {!done ? (
                <button
                  className="more"
                  aria-pressed={marked}
                  onClick={() => flag(marked ? flags.filter((k) => k !== i) : [...flags, i])}
                >
                  {marked ? "★ Flagged" : "☆ Flag for review"}
                </button>
              ) : (
                marked && <span>★ Flagged</span>
              )}
            </div>
            <h3>{q.prompt}</h3>
            {done ? (
              <div className="solution">
                <b>{objective(q) ? (match(q, s) ? "Correct" : "Review this answer") : "Self-review"}</b>
                <p>Your answer · {answer(q, s)}</p>
                <p>
                  {objective(q) ? "Key" : "Reference"} · {answer(q, q.key)}
                </p>
                <small>{q.why}</small>
              </div>
            ) : (
              <fieldset disabled={busy}>
                {q.options.length > 0 ? (
                  <>
                    <legend>{multi ? "Select all that apply" : "Choose one answer"}</legend>
                    {q.options.map((v, j) => {
                      const a = "ABCD"[j];
                      return (
                        <label key={j} className="test-choice">
                          <input
                            type={multi ? "checkbox" : "radio"}
                            name={"answer" + i}
                            checked={s.includes(a)}
                            onChange={() =>
                              update(
                                i,
                                !multi ? a : s.includes(a) ? s.replace(a, "") : [...s, a].sort().join(""),
                              )
                            }
                          />
                          {a}. {v}
                        </label>
                      );
                    })}
                  </>
                ) : q.kind === "Numerical" ? (
                  <input
                    inputMode="decimal"
                    maxLength={30}
                    aria-label={"Numerical answer " + (i + 1)}
                    placeholder="Enter a number"
                    value={s}
                    onChange={(e) => update(i, e.target.value)}
                  />
                ) : (
                  <>
                    <textarea
                      aria-label={"Written answer " + (i + 1)}
                      rows={q.kind === "Short" ? 3 : 6}
                      value={s}
                      onChange={(e) => update(i, e.target.value)}
                      maxLength={2500}
                      placeholder={
                        q.kind === "Short"
                          ? "Answer in a few sentences"
                          : "Structure your answer with examples"
                      }
                    />
                    <small>
                      {s.trim() ? s.trim().split(/\s+/).length : 0} words · {s.length}/2500 characters
                    </small>
                  </>
                )}
                {s && (
                  <button className="more" onClick={() => update(i, "")}>
                    Clear answer
                  </button>
                )}
              </fieldset>
            )}
          </section>
        );
      })}
      {error && <p role="alert">Unable to submit. Reopen the test to check its status.</p>}
      {!done ? (
        <button className="primary" disabled={busy} onClick={submit}>
          <ListChecks size={16} />
          Submit for review
        </button>
      ) : (
        <button className="outline" onClick={close}>
          Done reviewing
        </button>
      )}
    </section>
  );
}

export function Practice({ exam, name, showTests }: { exam: Exam; name: string; showTests: () => void }) {
  const { data, user, busy, run } = useCenter();
  const [custom, setCustom] = useState<Paper>();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("Mixed");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(data.today);
  const [at, setAt] = useState("09:00");
  const [minutes, setMinutes] = useState(15);
  const [started, start] = useState(false);
  const [preview, peek] = useState(false);
  const paper = custom ?? sample(exam);
  const failed = data.study.some((s) => s.test_time === at && s.day === day);
  const valid = name.length > 0 && name.length <= 72;
  async function read(file: File) {
    setError("");
    setReading(true);
    setCustom(undefined);
    setText("");
    setOffset(0);
    try {
      setText(await extract(file));
    } catch (e) {
      setError(message(e));
    } finally {
      setReading(false);
    }
  }
  function make(next: number) {
    try {
      setCustom(fromNotes(text, mode, next));
      setOffset(next);
      setError("");
      peek(true);
    } catch (e) {
      setError(message(e));
    }
  }
  if (started) return <Test paper={paper} exam={name} minutes={minutes} close={() => start(false)} />;
  return (
    <section className="stack">
      <div className="studio-layout">
        <section className="box studio-material">
          {user.role !== "owner" && (
            <small>
              Read-only session · Paste notes or try a sample here. File uploads, PDF export and scheduling
              require an owner account.
            </small>
          )}
          <div className="eyebrow">Your material</div>
          <h2>Turn notes into questions</h2>
          <label className="paper-drop">
            <UploadCloud /> {reading ? "Reading material…" : "Choose study material"}
            <input
              type="file"
              aria-label="Study material"
              disabled={reading || user.role !== "owner"}
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void read(file);
              }}
            />
            <small>Selectable PDF up to 25 pages, DOCX or TXT · 3 MiB</small>
          </label>
          <textarea
            rows={4}
            aria-label="Study notes"
            disabled={reading}
            maxLength={100000}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setCustom(undefined);
              setOffset(0);
              setError("");
            }}
            placeholder="Or paste a passage from your notes…"
          />
          <div className="eh-picks">
            {modes.map((x) => (
              <button
                key={x}
                aria-pressed={mode === x}
                onClick={() => {
                  setMode(x);
                  setCustom(undefined);
                  setOffset(0);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <small>
            Creates up to six recall prompts using your own sentences and keywords. Review the excerpts before
            studying. No model or external upload service. Scans need OCR first.
          </small>
          <div className="eh-picks">
            <button className="primary" disabled={reading || !text.trim()} onClick={() => make(0)}>
              Generate questions
            </button>
            {custom && (
              <button className="more" onClick={() => make(offset + custom.questions.length)}>
                <RotateCcw size={15} />
                Next excerpts
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
        <section className="box studio-schedule">
          <div className="eyebrow">{custom ? "From your material" : "Sample set"}</div>
          <h2>
            {paper.questions.length} {paper.questions.length === 1 ? "question" : "questions"}
          </h2>
          <p>{paper.label}</p>
          <div className="eh-picks">
            {[...new Set(paper.questions.map((q) => q.kind))].map((k) => (
              <span className="eh-badge" key={k}>
                {k}
              </span>
            ))}
          </div>
          {custom && (
            <button
              className="more"
              onClick={() => {
                setCustom(undefined);
                peek(false);
              }}
            >
              Restore sample paper
            </button>
          )}
          <label>
            Practice time
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[5, 10, 15, 20, 30, 45, 60, 90, 120, 180].map((n) => (
                <option key={n} value={n}>
                  {n} minutes
                </option>
              ))}
            </select>
          </label>
          <button className="primary" disabled={!valid || reading} onClick={() => start(true)}>
            <Timer size={16} />
            Start practice
          </button>
          <div className="eh-picks">
            <Pdf exam={name} paper={paper} />
            <Pdf exam={name} paper={paper} solutions />
          </div>
          <div className="eh-pair">
            <label>
              Test date
              <input type="date" min={data.today} value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
            <label>
              Start time
              <input type="time" value={at} onChange={(e) => setAt(e.target.value)} />
            </label>
          </div>
          <small>
            {user.timezone} · Private calendar only. Available on the scheduled day. Saves the paper,
            including excerpts, and your submitted answers. The original file is discarded.
          </small>
          {!valid && <small>Enter an exam name up to 72 characters in the planner.</small>}
          {failed && <small role="alert">Another test starts at this time.</small>}
          <button
            className="outline"
            disabled={busy || !valid || failed || reading || user.role !== "owner" || day < data.today || !at}
            onClick={async () => {
              if (await run(path, "POST", { exam: name, day, at, minutes, paper })) showTests();
              else setError("Could not save the test. Check your calendar before retrying.");
            }}
          >
            <CalendarPlus size={16} />
            Schedule test
          </button>
        </section>
      </div>
      <details className="box" open={preview} onToggle={(e) => peek(e.currentTarget.open)}>
        <summary>Preview questions</summary>
        {paper.questions.map((q, i) => (
          <div className="practice-preview" key={i + q.prompt}>
            <b>
              {i + 1} · {q.kind}
            </b>{" "}
            {q.prompt}
            {q.options.length > 0 && (
              <ol type="A">
                {q.options.map((option) => (
                  <li key={option}>{option}</li>
                ))}
              </ol>
            )}
            <details>
              <summary>Show solution {i + 1}</summary>
              <strong>{answer(q, q.key)}</strong>
              {q.why && <p>{q.why}</p>}
            </details>
          </div>
        ))}
      </details>
    </section>
  );
}

export function TestList({ explore }: { explore: () => void }) {
  const { data, edit } = useCenter();
  const items = data.study
    .filter((s) => s.test_time)
    .sort((a, b) => (a.day + a.test_time).localeCompare(b.day + b.test_time));
  return (
    <section className="box stack">
      <div className="eh-line">
        <h2>Practice calendar</h2>
        <button className="outline" onClick={explore}>
          Choose exam
        </button>
      </div>
      {!items.length && (
        <p>Choose an exam, open Practice and schedule a sample paper or a test from your notes.</p>
      )}
      {items.map((s) => (
        <button className="eh-slot" key={s.id} onClick={() => edit({ section: "study", item: s })}>
          {s.completed ? <Check /> : <AlarmClock />}
          <span>
            <small>
              {pretty(s.day)} · {s.minutes} min · {s.completed ? "View review" : "Scheduled"}
            </small>
            {s.title}
          </span>
          <FileText />
        </button>
      ))}
    </section>
  );
}

export function SavedTest({ item, close }: { item: Entry; close: () => void }) {
  const { data, user, run, busy } = useCenter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, set] = useState<Attempt>();
  const [started, start] = useState(false);
  const [error, fail] = useState(false);
  const [confirm, remove] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    let live = true;
    request<Attempt>(path + "/" + item.id)
      .then((r) => {
        if (live) set(r);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      el.close();
    };
  }, [item.id]);
  const exam = item.subject.slice("Exam · ".length);
  return (
    <dialog
      ref={dialog}
      className="editor eh test-dialog"
      aria-label="Scheduled practice"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="eh-line">
        <span className="eyebrow">
          {pretty(item.day)} · {item.test_time} · {item.minutes} min
        </span>
        <button className="icon" aria-label="Close practice" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      {error ? (
        <p role="alert">Cannot open this test. Close and try again.</p>
      ) : !state ? (
        <p>Loading test…</p>
      ) : started || state.answers ? (
        <Test
          item={item}
          exam={exam}
          minutes={item.minutes}
          paper={state.paper}
          previous={state.answers}
          close={close}
        />
      ) : (
        <section className="stack">
          <h2>{exam}</h2>
          <p>
            {state.paper.label} · {state.paper.questions.length} questions
          </p>
          {item.day > data.today && (
            <p>
              Available on {pretty(item.day)} in {user.timezone}.
            </p>
          )}
          <div className="eh-picks">
            <button
              disabled={item.day > data.today || user.role !== "owner"}
              onClick={() => start(true)}
              className="primary"
            >
              <BookOpenCheck size={16} />
              Begin test
            </button>
            <Pdf exam={exam} paper={state.paper} />
          </div>
        </section>
      )}
      {!started && user.role === "owner" && (
        <div className="eh-picks">
          <button
            disabled={busy}
            className="more"
            onClick={async () => {
              if (!confirm) remove(true);
              else if (await run("/dashboard/study/" + item.id, "DELETE")) close();
            }}
          >
            {confirm ? "Confirm removal of paper and answers" : "Remove test"}
          </button>
          {confirm && (
            <button className="outline" onClick={() => remove(false)}>
              Cancel
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
