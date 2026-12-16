import { useState } from "react";
import { useCenter, clock } from "../data";
import { LinkOut, More, Status, Bar } from "../ui";
import { stages } from "../editor";
import { fields, list, pairs, useCareer, type Detail, type Summary, type Job } from "./data";

function Tracking({ j, s }: { j: Job; s: Summary }) {
  const { run, busy } = useCenter();
  const [saved, set] = useState(false);
  const t = j.tracking;
  const local = t.interview ? new Date(t.interview) : null;
  const interview = local
    ? new Date(local.valueOf() - local.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : "";
  return (
    <form
      className="career-grid"
      onChange={() => set(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const values = fields(e.currentTarget);
        set(
          await run("/career/jobs/" + j.id, "PUT", {
            ...values,
            resume: values.resume || null,
            applied: values.applied || null,
            deadline: values.deadline || null,
            follow_up: values.follow_up || null,
            interview: values.interview ? new Date(values.interview).toISOString() : null,
          }),
        );
      }}
    >
      <label>
        Application stage
        <select name="stage" defaultValue={t.stage}>
          {["Discovered", ...stages].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Resume used
        <select name="resume" defaultValue={t.resume || ""}>
          <option value="">None recorded</option>
          {s.versions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} · {clock(v.created, s.settings.timezone)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Application date
        <input name="applied" type="date" defaultValue={t.applied || ""} />
      </label>
      <label>
        Deadline override
        <input type="date" name="deadline" defaultValue={t.deadline || ""} />
      </label>
      <label>
        Interview · {Intl.DateTimeFormat().resolvedOptions().timeZone}
        <input name="interview" type="datetime-local" defaultValue={interview} />
      </label>
      <label>
        Follow up on
        <input name="follow_up" type="date" defaultValue={t.follow_up || ""} />
      </label>
      <label>
        Recruiter contact
        <input name="recruiter" maxLength={300} defaultValue={t.recruiter || ""} />
      </label>
      <label>
        Application notes
        <textarea name="notes" maxLength={3000} defaultValue={t.notes} />
      </label>
      <button className="primary" disabled={busy}>
        Update tracker
      </button>
      {saved && <p role="status">Application updated locally.</p>}
    </form>
  );
}

function History({ d, s, mock = false }: { d: Detail; s: Summary; mock?: boolean }) {
  const rows = d.history.filter((e) => (e.kind === "Mock interview") === mock);
  return (
    <div>
      <h3>{mock ? "Evaluation history" : "Timeline"}</h3>
      {rows.length ? (
        rows.map((entry, i) => (
          <details key={entry.at + i} open={mock && i === 0}>
            <summary>
              {clock(entry.at, s.settings.timezone)} · {entry.kind} ·{" "}
              {entry.detail.stage || entry.detail.topic || ""}
            </summary>
            {Object.entries(entry.detail)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <p key={k}>
                  <b>{k.replaceAll("_", " ")}</b> · {Array.isArray(v) ? list(v) : v}
                </p>
              ))}
          </details>
        ))
      ) : (
        <p>No history yet.</p>
      )}
    </div>
  );
}

function Practice({ d, s }: { d: Detail; s: Summary }) {
  const { busy, run } = useCenter();
  const [index, set] = useState(0);
  const q = d.kit.questions[index] ?? d.kit.questions[0];
  return (
    <div className="career-stack">
      <p>Original practice prompts. These are not confirmed employer questions.</p>
      {d.kit.study.map((v) => (
        <p key={v}>{v}</p>
      ))}
      <div className="filters">
        {d.kit.questions.map((item, i) => (
          <button className="outline" aria-pressed={i === index} key={item.key} onClick={() => set(i)}>
            {item.key}
          </button>
        ))}
      </div>
      <h3>{q.question}</h3>
      <p>{q.why}</p>
      <form
        key={q.key}
        className="career-stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (
            await run("/career/jobs/" + d.id + "/practice", "POST", {
              answer: fields(form).answer,
              key: q.key,
            })
          )
            form.reset();
        }}
      >
        <label>
          Practice answer
          <textarea required minLength={5} maxLength={3000} rows={5} name="answer" />
        </label>
        <button className="primary" disabled={busy}>
          Evaluate answer
        </button>
      </form>
      <details>
        <summary>Answer guide and follow-up</summary>
        <p>Evaluates · {q.evaluates}</p>
        <p>{q.framework}</p>
        <p>Example · {q.example}</p>
        <p>Follow-up · {q.follow}</p>
        <LinkOut url={q.resource}>Further reading</LinkOut>
      </details>
      <History d={d} s={s} mock />
    </div>
  );
}

function Kit({ j, d }: { j: Job; d: Detail }) {
  const {
    run,
    busy,
    go,
    data: { google: g },
  } = useCenter();
  const k = d.kit;
  return (
    <div className="career-stack">
      <p>Check each claim and replace placeholders. The kit uses your active profile.</p>
      <h3>Professional summary</h3>
      <p>{k.summary}</p>
      {k.advice.map((v) => (
        <p key={v}>{v}</p>
      ))}
      <details>
        <summary>Tailored resume</summary>
        <pre>{k.resume}</pre>
        <button
          className="outline"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([k.resume], { type: "text/plain" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = "tailored-resume.txt";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          Download text draft
        </button>
      </details>
      <details>
        <summary>Cover letter and checklist</summary>
        <pre>{k.cover}</pre>
        {k.checklist.map((v) => (
          <label key={v} className="toggle-field">
            <input type="checkbox" />
            {v}
          </label>
        ))}
      </details>
      <h3>Recruiter draft</h3>
      <form
        className="career-stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run("/google/reviews", "POST", { action: "send", ...fields(e.currentTarget) }))
            go("approvals");
        }}
      >
        <label>
          Recipient
          <input
            type="email"
            name="recipient"
            required
            defaultValue={j.tracking.recruiter?.includes("@") ? j.tracking.recruiter : ""}
          />
        </label>
        <label>
          Subject
          <input name="subject" required maxLength={180} defaultValue={k.subject} />
        </label>
        <label>
          Message
          <textarea rows={7} name="body" required maxLength={3500} defaultValue={k.body} />
        </label>
        {g.connected ? (
          <button disabled={busy} className="primary">
            Prepare Gmail review
          </button>
        ) : (
          <p>Gmail disconnected. The draft stays local.</p>
        )}
      </form>
    </div>
  );
}

export function JobDetails({ j, s, practice = false }: { j: Job; s: Summary; practice?: boolean }) {
  const { result: d, error } = useCareer<Detail>("/jobs/" + j.id);
  const m = j.match;
  if (!d) return <p>{error || "Loading job details…"}</p>;
  return (
    <div className="career-stack career-detail">
      <div className="filters">
        <LinkOut url={j.url}>Original listing</LinkOut>
        {d.board && <LinkOut url={d.board}>Company board</LinkOut>}
        <Status>{j.source}</Status>
      </div>
      {practice ? (
        <Practice d={d} s={s} />
      ) : (
        <>
          <p>
            Published · {j.published || "Unknown"} / First seen · {j.first} / Retrieved ·{" "}
            {j.retrieved ? clock(j.retrieved, s.settings.timezone) : "Manual"}
          </p>
          <p>
            {j.salary || "Salary undisclosed"} · {m.employment || "Unspecified employment"} · Deadline{" "}
            {m.deadline || "unknown"}
          </p>
          <h3>
            Compatibility · {m.score}/100 · {m.band}
          </h3>
          <div className="career-scores">
            {Object.entries(m.points).map(([k, n]) => (
              <div key={k}>
                <small>
                  {k} · {n}/{s.weights[k]}
                  {m.unknown.includes(k) ? " · unknown" : ""}
                </small>
                <Bar value={(n * 100) / s.weights[k]} />
              </div>
            ))}
          </div>
          <p>Matched · {list(m.matched)}</p>
          <p>Required gaps · {list(m.missing)}</p>
          <p>Preferred gaps · {list(m.optional)}</p>
          {!!m.mentions.length && <p>Other mentions outside the score · {list(m.mentions)}</p>}
          <p>
            Experience · {m.years === null ? j.experience : m.years + " years minimum"} / Education ·{" "}
            {m.education || "Unknown"}
          </p>
          <p>Learning interests · {list(m.growth)}</p>
          <p>Review · {list(m.risks)}</p>
          <p>{m.tip}</p>
          <details>
            <summary>Recommendation · {m.rank.toFixed(1)} points</summary>
            <p>{pairs(m.reasons)}</p>
            <p>
              Unknown evidence earns half credit. A board link adds source context, without verifying the
              employer. Skill labels are estimates from the posting.
            </p>
          </details>
          <details>
            <summary>Job description and company research</summary>
            <p>
              {d.board ? "Employer board excerpts" : "User-entered listing excerpts"} · verify against
              the original source above. Announcement dates may differ from the listing date.
            </p>
            {Object.entries(d.kit.research).map(([k, v]) => (
              <p key={k}>
                <b>{k}</b> · {v}
              </p>
            ))}
            <h3>Related references and announcements</h3>
            {d.kit.references.length ? (
              d.kit.references.map((r) => (
                <div key={r.url + r.title}>
                  <LinkOut url={r.url}>{r.title}</LinkOut>
                  <small>
                    {r.source} · {r.kind} · {r.date || "Undated"} · User supplied
                  </small>
                  <p>{r.notes}</p>
                </div>
              ))
            ) : (
              <More tab="research" text="Add a dated reference with the company name" />
            )}
            <pre>{d.description || "No description provided."}</pre>
          </details>
          <details>
            <summary>Application tracker and timeline</summary>
            <Tracking key={JSON.stringify(j.tracking)} j={j} s={s} />
            <History d={d} s={s} />
          </details>
          <details>
            <summary>Tailored application kit</summary>
            <Kit j={j} d={d} />
          </details>
          <details>
            <summary>Interview practice</summary>
            <Practice d={d} s={s} />
          </details>
          {d.mail.length > 0 && (
            <details>
              <summary>Potential Gmail matches · {d.mail.length}</summary>
              {d.mail.map((m, i) => (
                <div key={i}>
                  <h3>
                    {m.category} · {m.subject}
                  </h3>
                  <small>
                    {m.match} · {m.sender}
                  </small>
                  <p>{m.suggestion}</p>
                </div>
              ))}
              <More tab="inbox" text="Review in Inbox" />
            </details>
          )}
        </>
      )}
    </div>
  );
}
