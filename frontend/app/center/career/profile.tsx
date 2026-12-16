import { useState } from "react";
import { FileText, Settings2, Upload } from "lucide-react";
import { API } from "../../api";
import { useCenter, clock } from "../data";
import { Panel, Empty, Status } from "../ui";
import { fields, list, useCareer, type Settings, type Summary, type Version } from "./data";

function Form({ p }: { p: Settings }) {
  const { busy, run } = useCenter();
  const [boards, change] = useState(p.boards);
  const [saved, save] = useState(false);
  function update(i: number, k: string, value: string) {
    change(boards.map((b, n) => (i === n ? { ...b, [k]: value } : b)));
    save(false);
  }
  return (
    <form
      className="career-stack"
      onChange={() => save(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = fields(e.currentTarget);
        save(
          await run("/career/settings", "PUT", {
            ...f,
            boards,
            scheduled: !!f.scheduled,
            daily: !!f.daily,
            weekly: !!f.weekly,
          }),
        );
      }}
    >
      <p>
        Use comma-separated preferences. Only your reviewed resume or the skills you enter in Workspace
        preferences count as skill evidence.
      </p>
      <div className="career-grid">
        {(
          [
            ["roles", "Target roles"],
            ["interests", "Learning interests"],
            ["locations", "Locations and modes"],
            ["levels", "Experience levels"],
            ["types", "Employment types"],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea name={key} defaultValue={p[key]} rows={key === "roles" ? 5 : 3} />
          </label>
        ))}
      </div>
      <h3>Public company boards</h3>
      <p>
        Enter the employer name and board slug from the official listing URL. Examples include Greenhouse
        / hackerrank and Lever / drivetrain. Requests send the board slug only. Check that the employer
        matches the board.
      </p>
      {boards.map((b, i) => (
        <div className="career-grid" key={i}>
          <label>
            Provider
            <select value={b.provider} onChange={(e) => update(i, "provider", e.target.value)}>
              <option value="greenhouse">Greenhouse</option>
              <option value="lever">Lever</option>
            </select>
          </label>
          <label>
            Board slug
            <input
              required
              maxLength={64}
              value={b.slug}
              onChange={(e) => update(i, "slug", e.target.value)}
            />
          </label>
          <label>
            Employer
            <input
              required
              maxLength={80}
              value={b.company}
              onChange={(e) => update(i, "company", e.target.value)}
            />
          </label>
          <button
            className="outline"
            type="button"
            onClick={() => {
              change(boards.filter((_, n) => n !== i));
              save(false);
            }}
          >
            Remove board
          </button>
        </div>
      ))}
      {boards.length < 5 && (
        <button
          className="outline"
          type="button"
          onClick={() => {
            change([...boards, { provider: "greenhouse", company: "", slug: "" }]);
            save(false);
          }}
        >
          Add board
        </button>
      )}
      <div className="career-grid">
        <label>
          Career time zone
          <input name="timezone" required defaultValue={p.timezone} />
        </label>
        <label>
          Daily run
          <input type="time" name="at" required defaultValue={p.at} />
        </label>
      </div>
      <div className="filters">
        {(["scheduled", "daily", "weekly"] as const).map((k, i) => (
          <label className="toggle-field" key={k}>
            <input type="checkbox" name={k} defaultChecked={p[k]} />
            {["Enable scheduler", "Daily report", "Weekly report"][i]}
          </label>
        ))}
      </div>
      <p className="muted">
        The local API must be running. Disable the scheduler to pause both discovery and automatic
        reports.
      </p>
      <button className="primary" disabled={busy}>
        Save career settings
      </button>
      {saved && <p role="status">Career preferences saved.</p>}
    </form>
  );
}

export function CareerSettings() {
  const { result, error } = useCareer<Summary>();
  return (
    <Panel title="Career preferences" icon={Settings2}>
      <div className="career">
        {result ? <Form p={result.settings} /> : <p>{error || "Loading career preferences…"}</p>}
      </div>
    </Panel>
  );
}

function Review({ id, remove }: { id: string; remove: () => void }) {
  const { result: v, error } = useCareer<Version>("/resumes/" + id);
  const { run, busy } = useCenter();
  const [saved, set] = useState(false);
  if (!v) return <p>{error || "Reading version…"}</p>;
  return (
    <Panel
      title={v.filename}
      icon={FileText}
      action={
        <a download className="more" href={API + "/career/resumes/" + id + "/file"}>
          Original file
        </a>
      }
    >
      <div className="career-stack">
        <p>
          Confirm only demonstrated skills. Each line number points to the heading in the extracted text.
          Saving makes this version active.
        </p>
        <details>
          <summary>Source text and skill mentions</summary>
          <p>Mentions only · {list(v.mentions)}</p>
          <pre>
            {v.text
              .split(/\r?\n/)
              .map((line, i) => i + 1 + "   " + line)
              .join("\n")}
          </pre>
        </details>
        <p className="muted">Review suggestions · {list(v.gaps)}</p>
        <form
          className="career-grid"
          onChange={() => set(false)}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = fields(e.currentTarget);
            set(
              await run("/career/resumes/" + id, "PUT", {
                ...f,
                years: f.years ? Number(f.years) : null,
              }),
            );
          }}
        >
          {Object.entries(v.profile).map(([k, value]) => (
            <label key={k}>
              {k === "years" ? "Years of experience" : k[0].toUpperCase() + k.slice(1)}
              {v.lines[k] ? " · line " + v.lines[k] : ""}
              {k === "years" ? (
                <input type="number" step=".1" min={0} max={80} name={k} defaultValue={value ?? ""} />
              ) : (
                <textarea rows={4} name={k} defaultValue={value ?? ""} />
              )}
            </label>
          ))}
          <button className="primary" disabled={busy}>
            Confirm and use resume
          </button>
          <button
            className="outline"
            type="button"
            disabled={busy}
            onClick={async () => {
              if (
                window.confirm("Delete this private resume and its profile?") &&
                (await run("/career/resumes/" + id, "DELETE"))
              )
                remove();
            }}
          >
            Delete version
          </button>
        </form>
        {saved && <p role="status">Profile confirmed. Matches updated.</p>}
      </div>
    </Panel>
  );
}

export function Resumes({ s, refresh }: { s: Summary; refresh: () => void }) {
  const [id, select] = useState(""),
    [busy, set] = useState(false),
    [error, fail] = useState("");
  const active = id || s.current || s.versions[0]?.id;
  return (
    <>
      <Panel title="Private resume versions" icon={Upload}>
        <div className="career-stack">
          <p>
            PDF, DOCX or UTF-8 text · 3 MiB per version. Choose a trusted document with selectable text.
            Processing stays local.
          </p>
          <form
            className="filters"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const file = new FormData(form).get("resume") as File;
              if (!file?.size || file.size > 3 * 1024 * 1024) {
                fail("Choose a file up to 3 MiB.");
                return;
              }
              set(true);
              fail("");
              try {
                const res = await fetch(API + "/career/resumes", {
                  method: "POST",
                  body: file,
                  credentials: "include",
                  headers: {
                    "X-Filename": encodeURIComponent(file.name),
                    "Content-Type": file.type || "application/octet-stream",
                    "X-Nexus-Request": "1",
                  },
                  signal: AbortSignal.timeout(30000),
                });
                const reply = await res.json();
                if (!res.ok) throw Error(reply.detail);
                form.reset();
                select(reply.id);
                refresh();
              } catch (e) {
                fail((e as Error).message);
              } finally {
                set(false);
              }
            }}
          >
            <input
              required
              type="file"
              aria-label="Resume file"
              accept=".txt,.pdf,.docx"
              name="resume"
            />
            <button className="primary" disabled={busy}>
              {busy ? "Parsing…" : "Upload resume"}
            </button>
          </form>
          {error && <p role="alert">{error}</p>}
          {!s.versions.length && (
            <Empty>Upload your first version to review the extracted profile.</Empty>
          )}
          {s.versions.map((v) => (
            <button
              key={v.id}
              className="outline"
              aria-pressed={v.id === active}
              onClick={() => select(v.id)}
            >
              {v.name} · {clock(v.created, s.settings.timezone)}{" "}
              <Status>{v.id === s.current ? "Active" : v.reviewed ? "Reviewed" : "Needs review"}</Status>
            </button>
          ))}
        </div>
      </Panel>
      {active && <Review key={active} id={active} remove={() => select("")} />}
    </>
  );
}
