import { useState } from "react";
import { Plus, Trash2, GitBranch, Check, Clock3 } from "lucide-react";
import { days, freshNode, type Overview, type Spec, type Schedule, type NodeSpec } from "./types";

const checks = ["task", "archive", "approval"];
export function Builder({
  initial,
  data,
  save,
  close,
  busy,
}: {
  initial: Spec;
  data: Overview;
  save: (s: Spec) => void;
  close: () => void;
  busy: boolean;
}) {
  const [spec, set] = useState(initial);
  const { schedule: s, steps } = spec;
  const timed = !["manual", "event"].includes(s.kind);
  function schedule(p: Partial<Schedule>) {
    set({ ...spec, schedule: { ...s, ...p } });
  }
  function update(i: number, p: Partial<NodeSpec>) {
    set({ ...spec, steps: steps.map((n, j) => (j === i ? { ...n, ...p } : n)) });
  }
  function remove(i: number) {
    set({
      ...spec,
      steps: steps
        .filter((_, j) => i !== j)
        .map((n) => ({
          ...n,
          after: n.after.filter((d) => d !== i).map((d) => (d > i ? d - 1 : d)),
        })),
    });
  }
  const invalid = steps.findIndex(
    (n) =>
      (["archive", "condition"].includes(n.tool) && !n.after.length) ||
      (n.tool === "career.rank" && !n.after.some((d) => steps[d].tool === "career.list")) ||
      (s.kind === "event" && ["archive", "career.discover"].includes(n.tool)),
  );
  const warning =
    invalid >= 0
      ? "Check step " +
        (invalid + 1) +
        ". Conditions and archives need inputs. Resume match needs Job opportunities. Event triggers cannot archive or discover jobs."
      : !s.days.length && ["weekly", "custom"].includes(s.kind)
        ? "Choose at least one weekday."
        : "";
  return (
    <form
      className="wf-stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!warning) save(spec);
      }}
    >
      <div className="box wf-stack">
        <div className="wf-row">
          <h2>Workflow builder</h2>
          <button type="button" className="outline" onClick={close}>
            Close editor
          </button>
        </div>
        <label>
          Workflow name
          <input
            required
            maxLength={90}
            value={spec.name}
            onChange={(e) => set({ ...spec, name: e.target.value })}
          />
        </label>
        <label>
          Purpose and reason for review
          <input
            maxLength={300}
            value={spec.description}
            onChange={(e) => set({ ...spec, description: e.target.value })}
          />
        </label>
        <div className="wf-fields">
          <label>
            Parallel steps
            <select
              value={spec.parallel}
              onChange={(e) => set({ ...spec, parallel: +e.target.value })}
            >
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? "Sequential" : n + " at a time"}
                </option>
              ))}
            </select>
          </label>
          <label className="wf-check">
            <input
              type="checkbox"
              checked={spec.alerts}
              onChange={(e) => set({ ...spec, alerts: e.target.checked })}
            />{" "}
            Report and update notifications
          </label>
        </div>
        <small>Approval and failure alerts always appear.</small>
      </div>
      <div className="wf-path">
        <section className="box wf-stack">
          <h3>
            <Clock3 size={18} /> Trigger
          </h3>
          <div className="wf-fields">
            <label>
              Frequency
              <select
                value={s.kind}
                onChange={(e) =>
                  schedule({
                    kind: e.target.value,
                    event: e.target.value === "event" ? data.events[0] : "",
                    times: s.times.slice(0, 1),
                  })
                }
              >
                {["manual", "daily", "weekly", "monthly", "custom", "event"].map((k) => (
                  <option key={k} value={k}>
                    {k[0].toUpperCase() + k.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            {s.kind === "event" && (
              <label>
                When this occurs
                <select value={s.event} onChange={(e) => schedule({ event: e.target.value })}>
                  {data.events.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            )}
            {timed && (
              <label>
                Time zone
                <input
                  required
                  value={s.timezone}
                  onChange={(e) => schedule({ timezone: e.target.value })}
                />
              </label>
            )}
            {s.kind === "monthly" && (
              <label>
                Day of month
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={s.month_day}
                  onChange={(e) => schedule({ month_day: +e.target.value })}
                />
              </label>
            )}
          </div>
          {["weekly", "custom"].includes(s.kind) && (
            <div className="wf-buttons">
              {days.map((d, i) => (
                <button
                  type="button"
                  className="outline"
                  key={d}
                  aria-pressed={s.days.includes(i)}
                  onClick={() =>
                    schedule({
                      days: s.days.includes(i)
                        ? s.days.filter((j) => j !== i)
                        : [...s.days, i].sort(),
                    })
                  }
                >
                  {d}
                </button>
              ))}
            </div>
          )}
          {timed && (
            <div className="wf-buttons">
              {s.times.map((v, i) => (
                <input
                  key={i}
                  type="time"
                  aria-label={"Time " + (i + 1)}
                  required
                  value={v}
                  onChange={(e) =>
                    schedule({ times: s.times.map((t, j) => (j === i ? e.target.value : t)) })
                  }
                />
              ))}
              {s.kind === "custom" && (
                <>
                  {s.times.length < 6 && (
                    <button
                      type="button"
                      className="outline"
                      onClick={() => schedule({ times: [...s.times, ""] })}
                    >
                      Add time
                    </button>
                  )}
                  {s.times.length > 1 && (
                    <button
                      type="button"
                      className="outline"
                      onClick={() => schedule({ times: s.times.slice(0, -1) })}
                    >
                      Remove last time
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </section>
        {steps.map((n, i) => (
          <section className="box wf-stack" key={i}>
            <div className="wf-row">
              <h3>
                <GitBranch size={18} /> Step {i + 1}{" "}
                {checks.includes(n.tool) && " · Approval required"}
              </h3>
              <button
                type="button"
                className="outline"
                disabled={steps.length === 1}
                aria-label={"Remove step " + (i + 1)}
                onClick={() => remove(i)}
              >
                <Trash2 />
              </button>
            </div>
            <div className="wf-fields">
              <label>
                Operation {i + 1}
                <select
                  value={n.tool}
                  onChange={(e) => update(i, { tool: e.target.value, prompt: "" })}
                >
                  {Object.entries(data.tools).map(([key, title]) => (
                    <option key={key} value={key}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
              {![
                "archive",
                "condition",
                "career.discover",
                "career.rank",
                "career.trends",
                "rbi.study",
              ].includes(n.tool) && (
                <label>
                  {n.tool === "task"
                    ? "Proposed task title"
                    : n.tool === "notify"
                      ? "Optional update"
                      : n.tool === "approval"
                        ? "Review instructions"
                        : "Agent input"}
                  <input
                    required={["task", "research.knowledge"].includes(n.tool)}
                    maxLength={n.tool === "task" ? 180 : 450}
                    value={n.prompt}
                    onChange={(e) => update(i, { prompt: e.target.value })}
                  />
                </label>
              )}
            </div>
            {i > 0 && (
              <div>
                <small>Wait for all selected steps. Leave empty to start independently.</small>
                <div className="wf-buttons">
                  {steps.slice(0, i).map((p, j) => (
                    <button
                      type="button"
                      className="outline"
                      key={j}
                      aria-pressed={n.after.includes(j)}
                      onClick={() =>
                        update(i, {
                          after: n.after.includes(j)
                            ? n.after.filter((d) => d !== j)
                            : [...n.after, j],
                        })
                      }
                    >
                      {j + 1} · {data.tools[p.tool]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!checks.includes(n.tool) && (
              <details>
                <summary>
                  Retries and timeout · {n.retries} {n.retries === 1 ? "retry" : "retries"} ·{" "}
                  {n.timeout}s
                </summary>
                <div className="wf-fields">
                  <label>
                    Retries
                    <input
                      required
                      type="number"
                      min="0"
                      max="3"
                      value={n.retries}
                      onChange={(e) => update(i, { retries: +e.target.value })}
                    />
                  </label>
                  <label>
                    Timeout in seconds
                    <input
                      required
                      type="number"
                      min="1"
                      max="60"
                      value={n.timeout}
                      onChange={(e) => update(i, { timeout: +e.target.value })}
                    />
                  </label>
                </div>
              </details>
            )}
          </section>
        ))}
        <div className="box wf-row">
          <button
            type="button"
            disabled={steps.length >= 12}
            className="outline"
            onClick={() => set({ ...spec, steps: [...steps, freshNode(steps.length)] })}
          >
            <Plus /> Add step
          </button>
          <h3>
            <Check size={18} /> End · Save report
          </h3>
        </div>
      </div>
      {warning && <p role="alert">{warning}</p>}
      <div className="wf-row">
        <small>Saving creates an inactive draft. Existing runs keep their original steps.</small>
        <button className="primary" disabled={busy || !!warning}>
          Save draft
        </button>
      </div>
    </form>
  );
}
