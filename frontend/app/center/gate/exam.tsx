import { useCallback, useEffect, useRef, useState } from "react";
import { request } from "../../api";
import { useCenter } from "../data";
import { Panel, LinkOut, Status } from "../ui";
import {
  type Session,
  type Props,
  type Question,
  type Stats,
  route,
  difficulties,
  values,
  show,
} from "./data";

export function Flags({ g, q }: { g: Props["g"]; q: Question }) {
  const { run, busy } = useCenter();
  return (
    <div className="filters">
      {["bookmark", "flag"].map((action) => {
        const chosen = g.flags[action].includes(q.key);
        return (
          <button
            key={action}
            className="outline"
            aria-pressed={chosen}
            disabled={busy}
            onClick={() => run("/gate/feedback", "PUT", { action, key: q.key, value: !chosen })}
          >
            {action === "flag"
              ? chosen
                ? "Flagged"
                : "Flag ambiguity"
              : chosen
                ? "Bookmarked"
                : "Bookmark"}
          </button>
        );
      })}
    </div>
  );
}

export function Results({ stats }: { stats: Record<string, Stats> }) {
  return (
    <div className="career-stack">
      {Object.entries(stats).map(([k, s]) => (
        <div className="record" key={k}>
          <span className="grow">
            <b>{k}</b>
            <small>
              {s.score}/{s.maximum} marks · {show(s)} · {s.average} s/item
            </small>
          </span>
          <Status>
            {s.wrong} wrong · {s.skipped} skipped
          </Status>
        </div>
      ))}
    </div>
  );
}

export function Solution({ q }: { q: Question }) {
  return (
    <div className="career-stack">
      <p>{q.statement}</p>
      {q.url && <LinkOut url={q.url}>Open source</LinkOut>}
      {q.options.map((o, i) => (
        <p key={i}>
          {"ABCD"[i]} · {o}
        </p>
      ))}
      <p>
        Response · {q.response || "Skipped"} / Key · {q.answer.replace(":", " to ")} / {q.seconds} s
      </p>
      <p>{q.solution}</p>
      {q.answer_url && <LinkOut url={q.answer_url}>Official answer key</LinkOut>}
    </div>
  );
}

type Actions = Props & { open: (id: string) => void; refresh: () => void };
export function StartSet({ g, open, refresh, mock }: { mock: boolean } & Actions) {
  const [source, select] = useState("Generated"),
    [mode, choose] = useState(mock ? "Mock" : "Practice");
  const full = mode === "Full mock";
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [subject, filter] = useState("");
  const [kind, setKind] = useState("");
  const topics = g.items.filter((t) => (source === "Generated" ? t.tutor : true));
  const subjects = Array.from(new Set(topics.map((t) => t.subject)));
  return (
    <Panel title={mock ? "Timed mock" : "Build a practice set"}>
      <form
        className="career-stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = values(e.currentTarget);
          const selected = new FormData(e.currentTarget).getAll("topics");
          const data = {
            mode,
            source,
            count: Number(f.count || 65),
            kind: f.kind || null,
            minutes: Number(f.minutes || 180),
            topics: full
              ? []
              : selected.length
                ? selected
                : topics.filter((t) => t.subject === subject).map((t) => t.topic),
            difficulty: f.difficulty || null,
            penalty: full || !!f.penalty,
            hints: !!f.hints,
            paper_set: f.paper_set || null,
          };
          wait(true);
          try {
            const result = await request<Session>("/gate/sessions", "POST", data);
            refresh();
            open(result.id);
          } catch (err) {
            fail((err as Error).message);
          } finally {
            wait(false);
          }
        }}
      >
        <div className="career-grid">
          {mock && (
            <label>
              Mock format
              <select
                value={mode}
                onChange={(e) => {
                  choose(e.target.value);
                  select("Generated");
                  filter("");
                }}
              >
                <option>Mock</option>
                <option>Full mock</option>
              </select>
            </label>
          )}
          <label>
            Question source
            <select
              value={source}
              onChange={(e) => {
                select(e.target.value);
                setKind("");
                filter("");
              }}
            >
              {(full
                ? ["Generated", "Official"]
                : ["Generated", "Official", "Imported", "Mistakes", "Bookmarks", "Yesterday"]
              ).map((k) => (
                <option key={k} value={k}>
                  {k === "Generated"
                    ? "AI-generated practice"
                    : k === "Yesterday"
                      ? "Yesterday’s errors"
                      : k}
                </option>
              ))}
            </select>
          </label>
          {source === "Official" && (
            <label>
              2026 paper
              <select name="paper_set" required>
                {Array.from(new Set(g.bank.map((q) => q.paper_set).filter(Boolean))).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
          {!full && (
            <>
              <label>
                Question count
                <input
                  type="number"
                  name="count"
                  required
                  min={1}
                  max={65}
                  defaultValue={mock ? 10 : 5}
                />
              </label>
              <label>
                Time limit in minutes
                <input
                  type="number"
                  name="minutes"
                  min="1"
                  max="240"
                  required
                  defaultValue={mock ? 30 : 10}
                />
              </label>
              <label>
                Question type
                <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
                  <option value="">Mixed types</option>
                  <option>MCQ</option>
                  <option>MSQ</option>
                  <option>NAT</option>
                  {source === "Generated" && (
                    <>
                      <option value="Concept">Concept · MCQ</option>
                      <option value="Assertion">Assertion and reason · MCQ</option>
                    </>
                  )}
                </select>
              </label>
              {kind === "Assertion" || kind === "Concept" ? (
                <p>One question per covered topic · Intermediate concepts (Medium)</p>
              ) : (
                source !== "Official" && (
                  <label>
                    Set difficulty
                    <select
                      name="difficulty"
                      key={source}
                      defaultValue={source === "Generated" ? g.profile.difficulty : ""}
                    >
                      {source !== "Generated" && <option value="">All levels</option>}
                      {difficulties.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </label>
                )
              )}
              <label>
                Subject filter
                <select value={subject} onChange={(e) => filter(e.target.value)}>
                  <option value="">Mixed subjects</option>
                  {subjects.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        {!full && (
          <details key={source + subject}>
            <summary>Focus topics · leave empty for all available</summary>
            <div className="gate-choices">
              {topics
                .filter((t) => !subject || t.subject === subject)
                .map((t) => (
                  <label className="toggle-field" key={t.topic}>
                    <input type="checkbox" name="topics" value={t.topic} />
                    {t.topic}
                  </label>
                ))}
            </div>
          </details>
        )}
        {!mock && (
          <label className="toggle-field">
            <input type="checkbox" name="hints" />
            Show formula hints where available
          </label>
        )}
        {!full && (
          <label className="toggle-field">
            <input type="checkbox" name="penalty" defaultChecked />
            Deduct one third of the question marks for incorrect MCQs
          </label>
        )}
        {full && (
          <p>
            65 questions · 100 marks · 180 minutes. Includes 10 General Aptitude questions. MCQ penalty
            applies.
          </p>
        )}
        <p>
          MSQ requires the exact set. No penalty for incorrect MSQ, NAT or skipped items.{" "}
          {g.scheme ? <LinkOut url={g.scheme}>Paper pattern</LinkOut> : "Local practice rules only."}
        </p>
        <p>
          {source === "Generated"
            ? "Original AI-generated templates. Topic coverage and difficulty are estimates."
            : source === "Official"
              ? "Open the original question paper in a separate tab for wording and figures. Timing starts immediately."
              : "Uses your own saved work."}
        </p>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || !!g.running} className="primary">
          {mock ? "Start timed mock" : "Start practice"}
        </button>
      </form>
    </Panel>
  );
}

function Timer({ test, expire }: { test: Session; expire: () => void }) {
  const [deadline] = useState(() => Date.now() + Date.parse(test.deadline) - Date.parse(test.server));
  const [left, update] = useState(
    Math.ceil((Date.parse(test.deadline) - Date.parse(test.server)) / 1000),
  );
  useEffect(() => {
    const id = setInterval(() => {
      const n = Math.ceil((deadline - Date.now()) / 1000);
      update(n);
      if (n <= 0) {
        clearInterval(id);
        expire();
      }
    }, 500);
    return () => clearInterval(id);
  }, [deadline, expire]);
  return (
    <b className="gate-timer">
      {Math.floor(Math.max(left, 0) / 60)}:{String(Math.max(0, left) % 60).padStart(2, "0")}
    </b>
  );
}

export function Exam({
  g,
  id,
  close,
  refresh,
}: Props & { id: string; close: () => void; refresh: () => void }) {
  const [test, set] = useState<Session>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [draft, enter] = useState<string | null>(null);
  const [incorrect, filter] = useState(false);
  const path = route + id;
  const lock = useRef(false);
  const load = useCallback(() => {
    request<Session>(path)
      .then((result) => {
        set(result);
        enter(null);
        fail("");
        if (result.finished) refresh();
      })
      .catch((e) => fail(e.message));
  }, [path, refresh]);
  useEffect(() => {
    let live = true;
    request<Session>(path)
      .then((v) => {
        if (live) set(v);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [path]);
  const q = test?.questions[test.cursor];
  const save = useCallback(
    async (answer: string, cursor: number, review: boolean) => {
      if (!test || !q || lock.current || test.finished) return false;
      lock.current = true;
      wait(true);
      fail("");
      try {
        const result = await request<Session>(path, "PUT", {
          answer,
          index: test.cursor,
          cursor,
          review,
          revision: test.revision,
        });
        set(result);
        enter(null);
        if (result.finished) refresh();
        return !result.finished;
      } catch (e) {
        fail((e as Error).message);
        return false;
      } finally {
        lock.current = false;
        wait(false);
      }
    },
    [test, q, path, refresh],
  );
  useEffect(() => {
    if (
      test &&
      q &&
      !test.finished &&
      draft !== null &&
      !busy &&
      !error &&
      (!draft || /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(draft))
    ) {
      const timer = setTimeout(() => void save(draft, test.cursor, q.review), 550);
      return () => clearTimeout(timer);
    }
  }, [draft, save, q, test, busy, error]);
  if (!test || !q)
    return (
      <p>
        {error || "Loading test…"} <button onClick={close}>Close</button>
      </p>
    );
  const current = test.cursor;
  const nav = (i: number) => save(draft ?? q.response, i, q.review);
  const total = test.questions.length;
  const remaining = test.questions.filter((x) => !x.response).length;
  const result = test.result;
  return (
    <Panel
      title={test.mode + " · " + test.source}
      action={
        test.finished ? (
          <button className="outline" onClick={close}>
            Close results
          </button>
        ) : (
          <Timer test={test} expire={load} />
        )
      }
    >
      <div className="career-stack">
        {error && (
          <p role="alert">
            {error} <button onClick={load}>Reload saved answers</button>
          </p>
        )}
        {test.finished ? (
          <>
            <h3>
              {test.expired ? "Time expired" : "Submitted"} · {result.score} / {result.maximum} marks
            </h3>
            <p>Practice result only. No official score or rank.</p>
            <p>
              {show(result)} · {result.correct} correct · {result.wrong} incorrect · {result.skipped}{" "}
              unanswered · {result.seconds} seconds · {result.average} s/item
            </p>
            <Results stats={test.subjects} />
            <details>
              <summary>Topic breakdown</summary>
              <Results stats={test.topics} />
            </details>
            <p>
              {result.wrong
                ? "Review the worked steps or official key. Retry incorrect items from Mistakes."
                : result.skipped
                  ? "Try the unanswered items in a shorter set."
                  : "Consolidate with a spaced recall session."}
            </p>
            <label className="toggle-field">
              <input type="checkbox" checked={incorrect} onChange={(e) => filter(e.target.checked)} />
              Only incorrect or skipped
            </label>
            {test.questions.map((item, i) =>
              incorrect && item.outcome === "Correct" ? null : (
                <details key={item.key}>
                  <summary>
                    Q{i + 1} · {item.topic} · {item.outcome} · {Number((item.thirds / 3).toFixed(2))}{" "}
                    marks
                  </summary>
                  <Solution q={item} />
                  <Flags g={g} q={item} />
                </details>
              ),
            )}
          </>
        ) : (
          <>
            <div className="filters">
              <Status>
                Q{current + 1} of {total}
              </Status>
              <Status>{q.kind}</Status>
              <Status>
                +{q.marks} / −{q.negative}
              </Status>
              <small>
                {q.source} · {q.difficulty}
              </small>
            </div>
            <p>
              {q.subject} / {q.topic}
            </p>
            <h3>{q.statement}</h3>
            {q.url && <LinkOut url={q.url}>Read original question</LinkOut>}
            {q.kind === "NAT" ? (
              <label>
                Numerical answer
                <input
                  disabled={busy}
                  value={draft ?? q.response}
                  onChange={(e) => {
                    enter(e.target.value);
                    fail("");
                  }}
                  inputMode="decimal"
                  placeholder="Decimal number"
                />
              </label>
            ) : (
              <div className="gate-options">
                {q.options.map((v, i) => {
                  const letter = "ABCD"[i],
                    checked = q.response.includes(letter);
                  return (
                    <button
                      key={i}
                      disabled={busy}
                      aria-pressed={checked}
                      onClick={() =>
                        save(
                          q.kind === "MCQ"
                            ? letter
                            : checked
                              ? q.response.replace(letter, "")
                              : q.response + letter,
                          current,
                          q.review,
                        )
                      }
                    >
                      <b>{letter}</b>
                      {v}
                    </button>
                  );
                })}
              </div>
            )}
            {q.hint && (
              <details>
                <summary>Formula hint</summary>
                {q.hint}
              </details>
            )}
            <div className="filters">
              <button className="outline" disabled={busy} onClick={() => save("", current, q.review)}>
                Clear answer
              </button>
              <button
                className="outline"
                disabled={busy}
                aria-pressed={q.review}
                onClick={() => save(draft ?? q.response, current, !q.review)}
              >
                {q.review ? "Unmark review" : "Mark for review"}
              </button>
              <small role="status">
                {busy ? "Saving…" : error || draft !== null ? "Unsaved" : "Answers saved"}
              </small>
            </div>
            <Flags g={g} q={q} />
            <div className="gate-palette">
              {test.questions.map((item, i) => (
                <button
                  key={item.key}
                  disabled={busy}
                  className={item.response ? "answered" : ""}
                  aria-current={current === i ? "step" : undefined}
                  onClick={() => nav(i)}
                >
                  {i + 1}
                  {item.review ? "*" : ""}
                </button>
              ))}
            </div>
            <p>
              {remaining} unanswered · {test.questions.filter((x) => x.review).length} marked for review
              (*) · Timer continues if you leave.
            </p>
            <div className="filters">
              <button
                className="outline"
                disabled={busy || current === 0}
                onClick={() => nav(current - 1)}
              >
                Previous
              </button>
              <button
                className="outline"
                disabled={busy || current + 1 === total}
                onClick={() => nav(current + 1)}
              >
                Next question
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm("Submit this set? Unanswered questions earn zero.")) return;
                  if (draft !== null && !(await nav(current))) return;
                  wait(true);
                  try {
                    set(await request<Session>(path + "/submit", "POST", {}));
                    refresh();
                  } catch (e) {
                    fail((e as Error).message);
                  } finally {
                    wait(false);
                  }
                }}
              >
                Submit test
              </button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
