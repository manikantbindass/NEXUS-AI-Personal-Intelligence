"use client";

import { useState } from "react";
import { CheckCheck, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { clock, matches, pretty, useCenter, type Task } from "./center/data";
import { Empty, Panel, Title, Search, Status } from "./center/ui";

export function TaskRow({ task: t }: { task: Task }) {
  const { data, edit, busy, run } = useCenter();
  const [changing, setChanging] = useState<boolean>();
  return (
    <div className="task">
      <label className={t.completed ? "line-through muted" : ""}>
        <input
          type="checkbox"
          checked={changing ?? t.completed}
          disabled={busy}
          onChange={async () => {
            setChanging(!t.completed);
            await run("/tasks/" + t.id, "PATCH", { completed: !t.completed });
            setChanging(undefined);
          }}
        />
        <span>
          {t.title}
          {t.due_date && (
            <small className={t.due_date < data.today && !t.completed ? "late" : ""}>
              {t.due_date === data.today ? "Today" : pretty(t.due_date)}
            </small>
          )}
        </span>
      </label>
      <Status>{t.category}</Status>
      <button
        aria-label={"Edit " + t.title}
        disabled={busy}
        onClick={() => edit({ section: "tasks", item: t })}
      >
        <Pencil size={15} />
      </button>
      <button
        aria-label={"Delete " + t.title}
        disabled={busy}
        onClick={() => {
          if (window.confirm("Delete this task? " + t.title)) void run("/tasks/" + t.id, "DELETE");
        }}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export default function Tasks({ reviewsOnly }: { reviewsOnly: boolean }) {
  const { user, data, busy, run, search } = useCenter();
  const [title, setTitle] = useState("");
  const pending = data.approvals.filter((r) => r.status === "pending");
  const found = data.tasks.filter((t) => matches(search, t.title, t.category));
  const history = data.approvals.filter((r) => r.status !== "pending");
  const requestReview = data.tasks.some((t) => t.completed) && !pending.length && (
    <button
      className="outline mt-4"
      disabled={busy}
      onClick={() => run("/approvals", "POST", { action: "tasks.clear_completed" })}
    >
      Review completed tasks
    </button>
  );
  return (
    <div className="stack">
      {reviewsOnly ? (
        <Title name="Approvals" description="Review exact changes and previous decisions." />
      ) : (
        <Title
          name="Tasks"
          description="Manage your priorities and deadlines."
          add={{ section: "tasks" }}
          label="Add with deadline"
        />
      )}
      <div className="split">
        {!reviewsOnly && (
          <Panel title="My tasks" icon={ListChecks}>
            <form
              className="filters"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run("/tasks", "POST", { title })) setTitle("");
              }}
            >
              <input
                aria-label="Task title"
                placeholder="Add a task"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={180}
              />
              <button className="primary" disabled={busy || !title.trim()}>
                <Plus />
                Add
              </button>
            </form>
            {(search || data.tasks.length > 4) && (
              <div className="filters">
                <Search placeholder="Filter tasks" />
              </div>
            )}
            {!found.length && (
              <Empty>
                {data.tasks.length
                  ? "No matching tasks."
                  : "No tasks yet. Add one above to get started."}
              </Empty>
            )}
            {found.map((t) => (
              <TaskRow task={t} key={t.id} />
            ))}
            {requestReview}
          </Panel>
        )}
        <Panel
          title="Approval center"
          icon={CheckCheck}
          action={<Status>{pending.length} pending</Status>}
        >
          {!pending.length && <Empty>No pending requests.</Empty>}
          {reviewsOnly && requestReview}
          {pending.map((r) => (
            <article key={r.id} className="review">
              <h3>Delete these completed tasks?</h3>
              <p>
                {data.assistant_reviews.includes(r.id)
                  ? "Requested through the Productivity agent"
                  : "Requested by you"}{" "}
                · Local tasks · High risk · Permanent deletion
              </p>
              <ul className="my-4 list-disc pl-6 wrap-anywhere">
                {r.snapshot.map((t) => (
                  <li key={t.id}>{t.title}</li>
                ))}
              </ul>
              <p>
                Expires {clock(r.expires_at, user.timezone)} · {user.timezone}
              </p>
              <div className="actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    run("/approvals/" + r.id + "/decision", "POST", { decision: "approve" })
                  }
                >
                  Approve deletion
                </button>
                <button
                  disabled={busy}
                  onClick={() => run("/approvals/" + r.id + "/decision", "POST", { decision: "reject" })}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
          {!reviewsOnly &&
            history.slice(0, 5).map((r) => (
              <p key={r.id} className="record">
                Clear completed tasks ({r.snapshot.length}) · {r.status}
              </p>
            ))}
        </Panel>
        {reviewsOnly && (
          <Panel title="Decision history">
            {history.map((r) => (
              <details key={r.id}>
                <summary>
                  Clear completed tasks ({r.snapshot.length}) · {r.status}
                </summary>
                <p>
                  {clock(r.decided_at ?? r.expires_at, user.timezone)} · {user.timezone}
                </p>
                {r.snapshot.map((t) => (
                  <p key={t.id}>{t.title}</p>
                ))}
              </details>
            ))}
            {!history.length && <Empty>No previous decisions.</Empty>}
          </Panel>
        )}
      </div>
    </div>
  );
}
