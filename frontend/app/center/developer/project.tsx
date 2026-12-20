import { useEffect, useState } from "react";
import { Panel } from "../ui";
import { request } from "../../api";
import { type Detail, type Act, root, date } from "./types";

type Props = { repo: Detail; act: Act };
export function Project({ repo, act }: Props) {
  const path = root + repo.id;
  return (
    <div className="split">
      <Panel title="Project plan">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void act(
              path,
              { phase: f.get("phase"), blocker: f.get("blocker"), monitored: f.has("monitored") },
              "PATCH",
            );
          }}
        >
          <label>
            Current phase
            <input name="phase" defaultValue={repo.phase} maxLength={100} />
          </label>
          <label>
            Known blockers
            <textarea name="blocker" defaultValue={repo.blocker} maxLength={320} />
          </label>
          <label className="toggle-field">
            <input type="checkbox" name="monitored" defaultChecked={repo.monitored} />
            Refresh every 30 minutes and on signed events
          </label>
          <button className="primary">Save project plan</button>
        </form>
      </Panel>
      <Panel title="Milestones">
        <form
          className="actions"
          onSubmit={async (e) => {
            e.preventDefault();
            const el = e.currentTarget;
            if (await act(path + "/milestones", { title: new FormData(el).get("title") }))
              el.reset();
          }}
        >
          <input
            name="title"
            aria-label="Milestone title"
            placeholder="Next milestone"
            required
            maxLength={220}
          />
          <button className="outline">Add milestone</button>
        </form>
        {repo.milestone.map((m) => (
          <label className="dev-item toggle-field" key={m.id_local}>
            <input
              type="checkbox"
              checked={m.done}
              onChange={() =>
                void act(path + "/milestones?item=" + m.id_local, { title: m.title, done: !m.done })
              }
            />
            {m.title} · {m.done ? "Completed" : "Pending"}
          </label>
        ))}
        <h3>Progress report</h3>
        <p>
          {repo.phase || "No phase recorded"} · {repo.milestone.filter((m) => m.done).length}{" "}
          completed · {repo.milestone.filter((m) => !m.done).length} pending
        </p>
        <p>
          Next ·{" "}
          {repo.blocker ||
            repo.milestone.find((m) => !m.done)?.title ||
            repo.snapshot[0]?.roadmap[0] ||
            "Sync to inspect this repository."}
        </p>
      </Panel>
    </div>
  );
}

export function Handoffs({
  repo,
  act,
  page,
  turn,
}: Props & { page: number; turn: (n: number) => void }) {
  const [collections, set] = useState<{ name: string; id: string }[]>([]),
    [msg, say] = useState("");
  useEffect(() => {
    void request<{ collections: typeof collections }>("/knowledge")
      .then((r) => set(r.collections))
      .catch(() => say("Knowledge unavailable. Retry by reopening Codex."));
  }, []);
  return (
    <>
      <Panel title="Prepare a Codex task">
        <p>
          Review the exact text before copying it. Approval unlocks a manual handoff only. NEXUS
          cannot start a Codex session or change GitHub.
        </p>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const el = e.currentTarget,
              f = new FormData(el);
            if (
              await act(root + repo.id + "/handoffs", {
                goal: f.get("goal"),
                collection: f.get("collection") || null,
              })
            )
              el.reset();
          }}
        >
          <label>
            Implementation goal
            <input
              name="goal"
              required
              maxLength={220}
              placeholder="Add a regression test for stale search results"
            />
          </label>
          <label>
            Optional project references
            <select name="collection">
              <option value="">No private document references</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <small>
            Matching document titles and locations are included. Check for private data before
            sharing.
          </small>
          <button className="primary" disabled={!repo.synced}>
            Prepare handoff
          </button>
        </form>
        {!repo.synced && <p>Sync first to capture repository context.</p>}
      </Panel>
      {msg && <p role="status">{msg}</p>}
      {repo.tasks.map((t) => {
        const path = "/github/handoffs/" + t.id;
        return (
          <Panel key={t.id} title={t.goal}>
            <small>
              {date(t.created)} · {t.status} · User-reported status
            </small>
            <pre>{t.prompt}</pre>
            {t.status === "pending" && (
              <>
                <p>Allow copying this prompt? Expires {date(t.expires)}.</p>
                <div className="actions">
                  {[true, false].map((approve) => (
                    <button
                      key={String(approve)}
                      className={approve ? "primary" : "outline"}
                      onClick={() => void act(path + "/decision", { approve, digest: t.digest })}
                    >
                      {approve ? "Approve handoff" : "Reject"}
                    </button>
                  ))}
                </div>
              </>
            )}
            {t.report && <p>{t.report}</p>}
            {["approved", "in progress", "blocked"].includes(t.status) && (
              <>
                <button
                  className="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(t.prompt);
                      say("Copied for manual handoff.");
                    } catch {
                      say("Clipboard unavailable. Select the approved text manually.");
                    }
                  }}
                >
                  Copy approved prompt
                </button>
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void act(path + "/report", {
                      report: f.get("report"),
                      status: f.get("status"),
                    });
                  }}
                >
                  <label>
                    Task status
                    <select name="status">
                      <option>in progress</option>
                      <option>blocked</option>
                      <option>completed</option>
                    </select>
                  </label>
                  <textarea aria-label="Progress report" required maxLength={3000} name="report" />
                  <button className="primary">Save report</button>
                </form>
              </>
            )}
          </Panel>
        );
      })}
      <div className="actions">
        {page > 1 && <button onClick={() => turn(page - 1)}>Newer tasks</button>}
        {repo.tasks.length === 20 && <button onClick={() => turn(page + 1)}>Older tasks</button>}
      </div>
    </>
  );
}
