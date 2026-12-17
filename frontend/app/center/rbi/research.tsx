import { useState } from "react";
import { request } from "../../api";
import { Panel, Empty, Status, LinkOut } from "../ui";
import { useCenter, matches } from "../data";
import { type Series, type Props, type Release, periods, form } from "./types";

export function Chart({ group: g }: { group: Series }) {
  const values = g.points.map((p) => Number(p.value)),
    min = Math.min(...values),
    max = Math.max(...values);
  const coords = values.map((v, i) => [
    values.length === 1 ? 150 : 10 + (280 * i) / (values.length - 1),
    min === max ? 40 : 70 - (60 * (v - min)) / (max - min),
  ]);
  const p = g.points.at(-1)!;
  return (
    <div className="career-role">
      <div>
        <small>
          {g.institution} · {g.country} · {g.origin}
        </small>
        <h3>
          {g.name} · {g.frequency} {g.basis}
        </h3>
      </div>
      <div className="fi-quote">
        <strong>
          {p.value} {g.unit}
        </strong>
        {g.delta !== null && (
          <Status>
            {Number(g.delta) > 0 ? "+" : ""}
            {g.delta} {g.unit === "%" ? "pp" : g.unit}
          </Status>
        )}
      </div>
      {coords.length > 1 && (
        <svg
          viewBox="0 0 300 80"
          role="img"
          aria-label={g.name + " by reference period, " + min + " to " + max + " " + g.unit}
        >
          <path d="M10 10H290M10 40H290M10 70H290" stroke="var(--line)" strokeDasharray="4 4" />
          <polyline
            points={coords.map((c) => c.join(",")).join(" ")}
            fill="none"
            stroke="var(--lime)"
            strokeWidth="2.5"
          />
          {coords.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={4} fill="var(--lime)">
              <title>
                {g.points[i].period} · {values[i]} {g.unit}
              </title>
            </circle>
          ))}
        </svg>
      )}
      <small>
        {g.points[0].period} {g.points.length > 1 && " → " + p.period} · {g.kind} · {p.status}
      </small>
      <details>
        <summary>Values and dates</summary>
        {g.points.map((x) => (
          <p key={x.period}>
            {x.period} · {x.value} {x.unit} · {x.status} ·{" "}
            <LinkOut url={x.url}>{x.published || x.revision}</LinkOut>
          </p>
        ))}
      </details>
    </div>
  );
}

export function Document({ x, s, study }: Props & { x: Release; study: () => void }) {
  const { busy, run, edit } = useCenter();
  const [term] = s.guide[x.topic];
  const prior = s.items.find((y) => y.identity === x.identity && y.version === x.version - 1);
  return (
    <details className="fi-document">
      <summary>
        {x.title} <Status>{x.topic}</Status>
        <small>
          {x.institution} · {x.published || "Publication date unknown"} · {x.origin} · v{x.version}
          {!x.current && " · Superseded"}
        </small>
      </summary>
      <div className="career-stack">
        <p>
          {x.category} · {x.source_class} {x.provider === "manual" && "(self-classified)"} · {x.section}{" "}
          {x.identifier} {x.department} {x.revision}
        </p>
        <p>{x.summary}</p>
        {[
          ["Reference period", x.reference],
          ["Event", x.event],
          ["Effective", x.effective],
          ["Deadline", x.deadline],
          ["Scope", x.affected],
          ["Provisions", x.provisions],
          ["Stated reasons", x.rationale],
          ["Tags", x.tags],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <p key={k}>
              <b>{k}</b> · {v}
            </p>
          ))}
        {prior && (
          <details>
            <summary>Changed fields · {x.changes.join(", ")}</summary>
            <p>Previous version · {prior.summary}</p>
            <LinkOut url={prior.url}>Prior source</LinkOut>
          </details>
        )}
        {x.points.map((p, i) => (
          <p key={i}>
            {p.name} · {p.country} · {p.period} · {p.status} ·{" "}
            <b>
              {p.value} {p.unit}
            </b>
          </p>
        ))}
        <p>
          Recorded {x.retrieved.slice(0, 10)}{" "}
          {x.provider === "archive" && "· Source reviewed " + s.reviewed}
        </p>
        <LinkOut url={x.url}>Read original publication</LinkOut>
        <p>
          <b>NEXUS interpretation · {term}</b>
          <br />
          {x.analysis}
        </p>
        <p>
          {s.syllabus.source && (
            <>
              Grade B General {s.syllabus.year} · Suggested connection to{" "}
              {["Economy", "Government", "Global finance"].includes(x.topic)
                ? "Economic and Social Issues"
                : "General Finance and Management"}{" "}
              · <LinkOut url={s.syllabus.source}>{s.syllabus.section}</LinkOut>
              <br />
            </>
          )}
          Study prompt · How does this development affect {term.toLowerCase()}? Which evidence could
          change your answer?
        </p>
        <div className="filters">
          {x.current && (
            <button
              disabled={busy}
              className="primary"
              onClick={async () => {
                if (await run("/rbi/practice", "POST", { release_id: x.id, mode: "Descriptive" }))
                  study();
              }}
            >
              Write an answer
            </button>
          )}
          <button
            className="outline"
            onClick={() =>
              edit({
                section: "sources",
                defaults: {
                  title: x.title.slice(0, 180),
                  source: x.institution,
                  url: x.url,
                  published: x.published || "",
                  category: x.topic === "Monetary policy" ? x.topic : "Indian economy",
                  kind: "Personal notes",
                },
              })
            }
          >
            Take notes
          </button>
        </div>
      </div>
    </details>
  );
}

export function Reports({ s, refresh }: Props & { refresh: () => void }) {
  const [message, set] = useState(""),
    [busy, wait] = useState(false),
    [q, search] = useState("");
  return (
    <Panel title="Cited briefings">
      <div className="career-stack">
        <p>
          Research local evidence by publication date. Weekly covers seven days. Monthly starts on the
          first day of the selected month. The top 15 results prioritize publisher records and matching
          terms.
        </p>
        <form
          className="career-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const v = form(e.currentTarget);
            wait(true);
            try {
              const res = await request<{ message: string }>("/rbi/reports", "POST", {
                ...v,
                topic: v.topic || null,
              });
              set(res.message);
              refresh();
            } catch (err) {
              set((err as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Research question
            <input
              required
              name="question"
              maxLength={180}
              defaultValue="What developments warrant study?"
            />
          </label>
          <div className="career-grid">
            <label>
              Window
              <select name="period">
                {periods.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Through
              <input type="date" name="end" required defaultValue={s.today} max={s.today} />
            </label>
            <label>
              Briefing topic
              <select name="topic">
                <option value="">All topics</option>
                {s.topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="primary" disabled={busy}>
            Generate briefing
          </button>
        </form>
        {message && <p role="status">{message}</p>}
        <input
          aria-label="Search reports"
          placeholder="Search reports"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {s.reports
          .filter((r) => matches(q, r.title, r.body))
          .map((r) => (
            <details key={r.id}>
              <summary>{r.title}</summary>
              {r.body.split("\n").map((line, i) =>
                s.items.some((x) => x.url === line) ? (
                  <LinkOut key={i} url={line}>
                    {line}
                  </LinkOut>
                ) : (
                  <p key={i}>{line}</p>
                ),
              )}
            </details>
          ))}
        {!s.reports.length && <Empty>No reports saved yet.</Empty>}
      </div>
    </Panel>
  );
}
