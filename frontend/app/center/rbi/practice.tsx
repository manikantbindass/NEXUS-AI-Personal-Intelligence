import { useState } from "react";
import { Panel, LinkOut, Status, Empty } from "../ui";
import { useCenter } from "../data";
import { type Props, type Exercise, form, modes } from "./types";
function Question({ s, q }: Props & { q: Exercise }) {
  const { busy, run } = useCenter();
  const x = s.items.find((v) => v.id === q.release_id);
  return (
    <div className="career-role">
      <div className="filters">
        <Status>{q.mode}</Status>
        <small>Generated practice · based on saved evidence · unofficial</small>
      </div>
      <h3>{q.prompt}</h3>
      {q.finished ? (
        <>
          <p>Your response · {q.response}</p>
          {q.answer && (
            <b>
              {q.outcome} · Key {q.answer}
            </b>
          )}
          {q.options.map((v, i) => (
            <p key={v}>
              {"ABCD"[i]} · {v}
            </p>
          ))}
          {q.feedback &&
            Object.entries(q.feedback).map(([label, v]) => (
              <p key={label}>
                <b>{label}</b> · {v}
              </p>
            ))}
          <p>
            <b>Review</b> · {q.solution}
          </p>
          {x && (
            <LinkOut url={x.url}>
              {x.institution} · {x.published || x.revision}
            </LinkOut>
          )}
        </>
      ) : (
        <form
          className="career-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run("/rbi/practice/" + q.id, "POST", { answer: f.getAll("answer").join("") });
          }}
        >
          {q.options.length ? (
            q.options.map((v, i) => (
              <label key={v} className="toggle-field">
                <input
                  name="answer"
                  type={q.mode === "MCQ" ? "radio" : "checkbox"}
                  value={"ABCD"[i]}
                  required={q.mode === "MCQ"}
                />
                {"ABCD"[i]} · {v}
              </label>
            ))
          ) : (
            <>
              <p>{x?.summary}</p>
              {x && <LinkOut url={x.url}>Read original</LinkOut>}
              <label>
                Written response
                <textarea required rows={8} name="answer" maxLength={6000} />
              </label>
            </>
          )}
          <button className="primary" disabled={busy}>
            Check answer
          </button>
        </form>
      )}
    </div>
  );
}
export function Study({ s }: Props) {
  const { busy, run, edit } = useCenter();
  const [filter, set] = useState("");
  const scored = s.exercises.filter((q) => q.outcome),
    correct = scored.filter((q) => q.outcome === "Correct").length;
  const pending = s.exercises.filter((q) => !q.finished);
  return (
    <div className="career-stack">
      <Panel title="Grade B study plan">
        <div className="career-stack">
          <p>
            {s.syllabus.year || "Choose an exam year in Sources"} · {s.syllabus.section}
          </p>
          {s.syllabus.source && (
            <>
              <LinkOut url={s.syllabus.source}>RBI Services Board · official syllabus</LinkOut>
              {s.syllabus.papers.map((paper) => (
                <p key={paper}>{paper}</p>
              ))}
              <p>Topic tags and questions are NEXUS study aids.</p>
            </>
          )}
          <p>
            Objective accuracy ·{" "}
            {scored.length ? Math.round((100 * correct) / scored.length) + "%" : "No attempts"} ·{" "}
            {correct}/{scored.length} correct · {pending.length} pending. Writing feedback checks text
            patterns and cited numbers. Verify factual accuracy independently.
          </p>
          <form
            className="career-stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = form(e.currentTarget);
              void run("/rbi/practice", "POST", {
                mode: f.mode,
                count: Number(f.count),
                topic: f.topic || null,
                weekly: !!f.weekly,
              });
            }}
          >
            <div className="career-grid">
              <label>
                Exercise format
                <select name="mode">
                  {modes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Practice topic
                <select name="topic">
                  <option value="">All topics</option>
                  {s.topics.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Exercises
                <input type="number" min={1} max={20} required defaultValue={1} name="count" />
              </label>
            </div>
            <label className="toggle-field">
              <input type="checkbox" name="weekly" />
              Last seven publication days
            </label>
            <button disabled={busy} className="primary">
              Generate exercises
            </button>
          </form>
          <div className="filters">
            <button
              className="outline"
              onClick={() =>
                edit({ section: "study", defaults: { kind: "Revision", subject: "RBI Grade B" } })
              }
            >
              Schedule revision
            </button>
            <button
              className="outline"
              onClick={() =>
                edit({ section: "sources", defaults: { category: "Banking", kind: "Personal notes" } })
              }
            >
              Add topic note
            </button>
          </div>
        </div>
      </Panel>
      <Panel title="Daily current affairs">
        <div className="career-stack">
          <p>Publications dated {s.today} in your library</p>
          {!s.items.some((x) => x.current && x.published === s.today) && (
            <Empty>No publications for today. Check Sources for new releases.</Empty>
          )}
          {s.items
            .filter((x) => x.current && x.published === s.today)
            .map((x) => (
              <details key={x.id}>
                <summary>
                  {x.title} · {x.origin}
                </summary>
                <p>
                  {x.institution} · {x.category} · {x.summary}
                </p>
                <p>Study term · {s.guide[x.topic][0]}</p>
                <p>NEXUS interpretation · {x.analysis}</p>
                <LinkOut url={x.url}>Read the original</LinkOut>
              </details>
            ))}
        </div>
      </Panel>
      <Panel title="Practice queue">
        <div className="career-stack">
          {pending.map((q) => (
            <Question s={s} key={q.id} q={q} />
          ))}
          {!pending.length && <Empty>Select a format to prepare a source-based exercise.</Empty>}
        </div>
      </Panel>
      <Panel title="Answer history">
        <div className="career-stack">
          <select aria-label="Show attempts" value={filter} onChange={(e) => set(e.target.value)}>
            <option value="">All attempts</option>
            <option>Incorrect</option>
            <option>Correct</option>
          </select>
          {s.exercises
            .filter((q) => q.finished && (!filter || q.outcome === filter))
            .map((q) => (
              <details key={q.id}>
                <summary>
                  {q.outcome || "Writing"} · {q.prompt}
                </summary>
                <Question s={s} q={q} />
              </details>
            ))}
        </div>
      </Panel>
    </div>
  );
}
