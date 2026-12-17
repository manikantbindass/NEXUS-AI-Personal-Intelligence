import { useState } from "react";
import { API } from "../../api";
import { useCenter, matches } from "../data";
import { Panel, Status, LinkOut, Empty } from "../ui";
import { type Props, type GateData, difficulties, levels, show, values } from "./data";
import { Flags, Solution } from "./exam";

function ImportRows({ path, example, label }: { path: string; example: object; label: string }) {
  const { run, busy } = useCenter();
  const [error, show] = useState("");
  const [body, set] = useState("");
  return (
    <details>
      <summary>{label}</summary>
      <div className="career-stack">
        <p>
          Only import content you have permission to use. Paste one JSON object or an array, or load a
          UTF-8 JSON file up to 60 KiB. Replace the format example with your own data. All imports stay
          unverified.
        </p>
        <pre>{JSON.stringify(example, null, 2)}</pre>
        <input
          type="file"
          aria-label={label + " JSON file"}
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > 61440) return show("Choose a file under 60 KiB.");
            set(await file.text());
          }}
        />
        <textarea
          rows={6}
          aria-label={label + " JSON"}
          value={body}
          onChange={(e) => set(e.target.value)}
        />
        <button
          className="outline"
          disabled={busy || !body}
          onClick={async () => {
            try {
              const rows = JSON.parse(body);
              if (await run("/gate/" + path, "POST", Array.isArray(rows) ? rows : [rows])) {
                show("Import saved.");
                set("");
              } else show("Check the format and duplicates.");
            } catch {
              show("Invalid JSON.");
            }
          }}
        >
          Import records
        </button>
        {error && <p role="status">{error}</p>}
      </div>
    </details>
  );
}
function TopicOptions({ g }: { g: GateData }) {
  return (
    <>
      {g.items.map((t) => (
        <option key={t.topic}>{t.topic}</option>
      ))}
    </>
  );
}
export function Syllabus({ g }: Props) {
  const { run, busy } = useCenter();
  const [query, search] = useState("");
  const items = g.items.filter((t) => matches(query, t.subject, t.unit, t.topic, t.subtopics));
  return (
    <Panel title="Syllabus and recall">
      <div className="career-stack">
        <p>
          The study map groups selected concepts from the linked PDFs. Prerequisites are suggestions. Use
          the full source to check coverage. Imported topics remain unverified.
        </p>
        <ImportRows
          label="Import personal syllabus"
          path="topics"
          example={{
            subject: "Subject",
            unit: "Unit",
            topic: "Unique topic name",
            version: "My outline v1",
            subtopics: "Subtopics",
            prerequisite: "",
            url: "",
          }}
        />
        <input
          type="search"
          aria-label="Search syllabus"
          placeholder="Find a topic, unit or subtopic"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {Array.from(new Set(items.map((t) => t.subject))).map((s) => (
          <section className="career-stack" key={s}>
            <h3>{s}</h3>
            {items
              .filter((t) => t.subject === s)
              .map((t) => (
                <details key={t.topic}>
                  <summary>
                    {t.completed ? "✓ " : ""}
                    {t.topic} · {t.confidence ?? 0}/5 · {show(t.stats)}
                  </summary>
                  <div className="career-stack">
                    <p>
                      {t.unit} / {t.subtopics || "No subtopics"} · {t.version} ·{" "}
                      {t.official ? "Official source" : "Unverified import"}
                    </p>
                    {t.url && <LinkOut url={t.url}>Syllabus source</LinkOut>}
                    {t.prerequisite && <p>Study first · {t.prerequisite}</p>}
                    <p>
                      {t.signals.join(" · ")} {t.action} {t.tutor && "Tutor available."}
                    </p>
                    <p>
                      Last review · {t.last || "None"} / Next · {t.next || "Unscheduled"} / Recall ·{" "}
                      {t.recalls ?? 0} of {t.reviews ?? 0}
                    </p>
                    <form
                      className="career-stack"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = values(e.currentTarget);
                        const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
                        void run("/gate/progress", "PUT", {
                          topic: t.topic,
                          confidence: Number(f.confidence),
                          challenge: f.challenge,
                          completed: !!f.completed,
                          recall: button?.value || null,
                        });
                      }}
                    >
                      <label>
                        Topic difficulty
                        <select name="challenge" defaultValue={t.challenge || "Medium"}>
                          {difficulties.map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Confidence out of five
                        <input
                          name="confidence"
                          type="number"
                          required
                          min={0}
                          max={5}
                          defaultValue={t.confidence ?? 0}
                        />
                      </label>
                      <label className="toggle-field">
                        <input type="checkbox" name="completed" defaultChecked={t.completed} />
                        Topic complete
                      </label>
                      <div className="filters">
                        <button className="primary" disabled={busy}>
                          Save progress
                        </button>
                        <button className="outline" disabled={busy} value="Remembered">
                          Remembered
                        </button>
                        <button className="outline" disabled={busy} value="Forgotten">
                          Forgotten
                        </button>
                      </div>
                    </form>
                  </div>
                </details>
              ))}
          </section>
        ))}
        {!items.length && <Empty>No matching topics. Add your own syllabus above.</Empty>}
      </div>
    </Panel>
  );
}

export function Tutor({ g }: Props) {
  const { run, busy } = useCenter();
  const [topic, select] = useState(g.chat.at(-1)?.topic || Object.keys(g.lessons)[0] || "");
  return (
    <Panel title="Concept tutor">
      <div className="career-stack">
        <p>
          Local, AI-authored lessons in English. Ask for a formula, comparison, common mistake, another
          example or a short recap. Source links establish syllabus scope. Worked solutions are original.
        </p>
        {topic ? (
          <>
            <form
              className="career-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = values(e.currentTarget);
                const field = e.currentTarget.elements.namedItem("prompt") as HTMLInputElement;
                if (await run("/gate/tutor", "POST", { ...f, topic })) field.value = "";
              }}
            >
              <div className="career-grid">
                <label>
                  Lesson
                  <select value={topic} onChange={(e) => select(e.target.value)}>
                    {Object.keys(g.lessons).map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Explanation level
                  <select name="level" defaultValue={g.profile.level}>
                    {levels.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Question or follow-up
                <input name="prompt" required maxLength={600} placeholder="Explain from the beginning" />
              </label>
              <button className="primary" disabled={busy}>
                Ask tutor
              </button>
            </form>
            {[...g.chat]
              .reverse()
              .filter((c) => c.topic === topic)
              .map((c, i) => (
                <div className="gate-card" key={i}>
                  <small>
                    {c.level} · {c.topic}
                  </small>
                  <h3>{c.prompt}</h3>
                  <pre>{c.answer}</pre>
                  {c.url && <LinkOut url={c.url}>Syllabus</LinkOut>}
                </div>
              ))}
          </>
        ) : (
          <Empty>No lessons for this map.</Empty>
        )}
      </div>
    </Panel>
  );
}

export function Library({ g, refresh }: Props & { refresh: () => void }) {
  const { run, busy } = useCenter();
  const [q, set] = useState(""),
    [message, notify] = useState(""),
    [saved, only] = useState(false);
  return (
    <div className="career-stack">
      <Panel title="Notes and formulas">
        <div className="career-stack">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Subject, topic, tag or phrase"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <label className="toggle-field">
            <input type="checkbox" checked={saved} onChange={(e) => only(e.target.checked)} />
            Saved notes only
          </label>
          <details>
            <summary>Add a note or formula</summary>
            <form
              className="career-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = values(form);
                if (await run("/gate/notes", "POST", { ...f, saved: !!f.saved })) form.reset();
              }}
            >
              <div className="career-grid">
                <label>
                  Note title
                  <input required name="title" maxLength={180} />
                </label>
                <label>
                  Note topic
                  <select name="topic">
                    <TopicOptions g={g} />
                  </select>
                </label>
                <label>
                  Note type
                  <select name="category">
                    {["Note", "Formula", "Definition", "Theorem", "Shortcut", "Mistake"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Tags
                  <input name="tags" />
                </label>
                <label>
                  Source URL
                  <input type="url" name="url" placeholder="https://" />
                </label>
              </div>
              <label>
                Note text
                <textarea rows={5} name="text" required maxLength={12000} />
              </label>
              <label className="toggle-field">
                <input name="saved" type="checkbox" />
                Bookmark this note
              </label>
              <button className="primary" disabled={busy}>
                Save note
              </button>
            </form>
          </details>
          <details>
            <summary>Import study document</summary>
            <form
              className="career-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = new FormData(form);
                const file = f.get("file") as File;
                if (!file.size || file.size > 3145728) return notify("Select a document up to 3 MiB.");
                notify("Reading…");
                try {
                  const res = await fetch(
                    API + "/gate/notes/file?topic=" + encodeURIComponent(String(f.get("topic"))),
                    {
                      method: "POST",
                      credentials: "include",
                      headers: {
                        "X-Nexus-Request": "1",
                        "X-Filename": encodeURIComponent(file.name),
                        "Content-Type": file.type || "application/octet-stream",
                      },
                      body: file,
                      signal: AbortSignal.timeout(30000),
                    },
                  );
                  if (!res.ok) throw Error((await res.json()).detail);
                  notify("Document imported.");
                  form.reset();
                  refresh();
                } catch (err) {
                  notify((err as Error).message);
                }
              }}
            >
              <p>
                Use trusted PDF, DOCX or TXT files up to 3 MiB that you have permission to store. Only
                extracted text and file references are saved.
              </p>
              <label>
                Document topic
                <select name="topic">
                  <TopicOptions g={g} />
                </select>
              </label>
              <input name="file" aria-label="Document" type="file" accept=".pdf,.docx,.txt" required />
              <button className="outline">Import text</button>
              <p role="status">{message}</p>
            </form>
          </details>
          {g.notes
            .filter(
              (n) =>
                (!saved || n.saved) &&
                matches(
                  q,
                  n.title,
                  n.topic,
                  n.tags,
                  n.text,
                  n.category,
                  g.items.find((t) => t.topic === n.topic)?.subject || "",
                ),
            )
            .map((n) => (
              <details key={n.id}>
                <summary>
                  {n.saved ? "★ " : ""}
                  {n.title} · {n.category}
                </summary>
                <small>
                  {n.topic} · {n.tags}
                </small>
                <pre>{n.text}</pre>
                {n.url && <LinkOut url={n.url}>Reference</LinkOut>}
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() =>
                    window.confirm("Delete this private note?") &&
                    run("/gate/materials/" + n.id, "DELETE")
                  }
                >
                  Delete note
                </button>
              </details>
            ))}
          {!saved &&
            Object.entries(g.lessons)
              .filter(([topic, l]) =>
                matches(
                  q,
                  topic,
                  l.formula,
                  l.meaning,
                  g.items.find((t) => t.topic === topic)?.subject || "",
                ),
              )
              .map(([topic, l]) => (
                <details key={topic}>
                  <summary>
                    {topic} · {l.formula}
                  </summary>
                  <p>
                    {l.meaning} {l.derive}
                  </p>
                  <p>Watch for · {l.pitfall}</p>
                </details>
              ))}
        </div>
      </Panel>
      <Panel title="Study resources">
        <div className="career-stack">
          {g.resources
            .filter((r) => matches(q, r.topic, r.title, r.provider))
            .map((r) => (
              <div key={r.url}>
                <LinkOut url={r.url}>{r.title}</LinkOut>
                <p>
                  {r.topic} · {r.provider} · {r.kind} · {r.level} · Allow {r.minutes} min · Source
                  checked {r.verified}
                </p>
              </div>
            ))}
        </div>
      </Panel>
    </div>
  );
}

export function Bank({ g, errors = false }: Props & { errors?: boolean }) {
  const { run, busy } = useCenter();
  const [q, set] = useState(""),
    [filters, filter] = useState<Record<string, string>>({}),
    [limit, more] = useState(12);
  const rows = errors ? g.mistakes : g.bank;
  const fields = [
    "source_year",
    "paper_set",
    "subject",
    "topic",
    "kind",
    "difficulty",
    "source",
  ] as const;
  const shown = rows.filter(
    (item) =>
      matches(q, item.key, item.statement, item.subject, item.topic, item.source_number || "") &&
      fields.every((k) => !filters[k] || String(item[k]) === filters[k]) &&
      (!filters.tag || g.flags[filters.tag].includes(item.key)),
  );
  return (
    <Panel
      title={errors ? "Mistake notebook" : "Previous-year papers and imports"}
      action={<Status>{shown.length} items</Status>}
    >
      <div className="career-stack">
        {!errors && (
          <>
            <p>
              Official entries link to the 2026 master papers and keys. Topic tags are editorial and some
              questions are unclassified. Official difficulty ratings are unavailable. Imported keys and
              explanations are unverified.
            </p>
            <ImportRows
              label="Import or create questions"
              path="questions"
              example={{
                topic: g.items[0]?.topic || "Topic",
                statement: "Your authorized question",
                kind: "MCQ",
                difficulty: "Easy",
                marks: 1,
                options: ["First", "Second", "Third", "Fourth"],
                answer: "A",
                solution: "Your explanation",
                url: "",
              }}
            />
            <p>
              Use four choices for MCQ or MSQ, e.g. AC for two correct options. For NAT, use an empty
              options array and a number or inclusive range like 4.2:4.3. Optional fields include
              source_year, source_number and hint.
            </p>
          </>
        )}
        <input
          type="search"
          aria-label="Find questions"
          placeholder="Question ID or topic"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <div className="filters">
          {fields.map((k) => (
            <select
              aria-label={"Filter " + k}
              key={k}
              onChange={(e) => filter({ ...filters, [k]: e.target.value })}
            >
              <option value="">All {k.replace("_", " ")}</option>
              {Array.from(new Set(rows.map((item) => item[k])))
                .filter(Boolean)
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          ))}
          <select
            aria-label="Saved questions"
            onChange={(e) => filter({ ...filters, tag: e.target.value })}
          >
            <option value="">Any status</option>
            <option value="bookmark">Bookmarked</option>
            <option value="flag">Flagged</option>
          </select>
        </div>
        {shown.slice(0, limit).map((item) => (
          <details key={item.key}>
            <summary>
              {item.source === "Official" ? item.key : item.topic} · {item.kind} · {item.marks} marks
            </summary>
            <div className="career-stack">
              {errors ? (
                <Solution q={item} />
              ) : (
                <>
                  <p>{item.statement}</p>
                  {item.url && <LinkOut url={item.url}>Question source</LinkOut>}
                  <p>
                    {item.topic} · {item.attempts?.join(" / ") || "No attempts"}
                  </p>
                </>
              )}
              <Flags q={item} g={g} />
              <div className="filters">
                <button
                  className="primary"
                  disabled={busy || !!g.running}
                  onClick={() =>
                    run("/gate/sessions", "POST", {
                      source: errors ? "Mistakes" : item.source,
                      ids: [item.key],
                      count: 1,
                      minutes: 4,
                    })
                  }
                >
                  Attempt this item
                </button>
                {errors && (
                  <button
                    className="outline"
                    onClick={() =>
                      run("/gate/feedback", "PUT", { key: item.key, action: "resolve", value: true })
                    }
                  >
                    Mark resolved
                  </button>
                )}
                {item.id && !errors && (
                  <button
                    className="outline"
                    onClick={() =>
                      window.confirm(
                        "Delete the imported question? Existing tests retain their copies.",
                      ) && run("/gate/materials/" + item.id, "DELETE")
                    }
                  >
                    Delete import
                  </button>
                )}
              </div>
            </div>
          </details>
        ))}
        {shown.length > limit && (
          <button className="outline" onClick={() => more(limit + 12)}>
            Show more
          </button>
        )}
        {!shown.length && (
          <Empty>
            {errors
              ? "No unresolved mistakes match."
              : "No matching questions. You can import an authorized question bank."}
          </Empty>
        )}
      </div>
    </Panel>
  );
}
