import { useEffect, useState } from "react";
import { request } from "../../api";
import { useCenter, clock } from "../data";
import { root, changed, type Review, type Detail, type Overview } from "./types";

export function WorkflowApprovals() {
  const { user } = useCenter();
  const [rows, set] = useState<Review[]>();
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    function load() {
      request<Review[]>(root + "/approvals")
        .then((items) => {
          if (active) set(items);
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    }
    load();
    const timer = setInterval(load, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [revision]);
  async function decide(r: Review, decision: string) {
    lock(true);
    fail("");
    try {
      await request(root + "/runs/" + r.run + "/decision", "POST", {
        decision,
        fingerprint: r.fingerprint,
      });
      changed();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
      refresh((v) => v + 1);
    }
  }
  return (
    <section className="wf wf-stack box">
      <h2>Workflow approvals</h2>
      {error && <p role="alert">{error}</p>}
      {!rows && !error && <small>Checking for workflow decisions…</small>}
      {rows?.length === 0 && !error && <small>No workflow decisions waiting.</small>}
      {rows?.map((r) => (
        <div className="wf-stack wf-review" key={r.fingerprint}>
          <div className="wf-row">
            <strong>{r.action}</strong>
            <span className="wf-tag">{r.risk}</span>
          </div>
          <p>{r.reason}</p>
          <small>
            {r.agent} · Run {r.run} · v{r.version} · Step {r.step + 1} · Expires{" "}
            {clock(r.expires, user.timezone)} {user.timezone}
          </small>
          {r.filename && <strong>{r.filename}</strong>}
          <pre>{r.change}</pre>
          <div className="wf-buttons">
            <button disabled={busy} className="primary" onClick={() => decide(r, "approve")}>
              Approve this step
            </button>
            <button disabled={busy} className="outline" onClick={() => decide(r, "reject")}>
              Reject and cancel
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export function Inspect({
  run: r,
  data,
  busy,
  act,
  back,
}: {
  run: Detail;
  data: Overview;
  busy: boolean;
  act: (url: string, body?: object) => void;
  back: () => void;
}) {
  const { user, go, data: workspace } = useCenter();
  const path = "/runs/" + r.id;
  return (
    <div className="wf-stack">
      <div className="box wf-stack">
        <div className="wf-row">
          <button onClick={back} className="outline">
            All runs
          </button>
          <span className="wf-tag">{r.status.replaceAll("_", " ")}</span>
        </div>
        <h2>
          {r.name} · v{r.version}
        </h2>
        <small>
          {r.trigger} · {clock(r.created, user.timezone)} · {r.duration ?? 0}s · {r.retries} retries
          · {r.restarts} lease recoveries
        </small>
        {r.reason && <p>{r.reason}</p>}
        <div className="wf-buttons">
          {r.status === "WAITING_FOR_APPROVAL" && (
            <button className="primary" onClick={() => go("approvals")}>
              Review in Approvals
            </button>
          )}
          {["RUNNING", "WAITING_FOR_APPROVAL"].includes(r.status) && (
            <button className="outline" disabled={busy} onClick={() => act(path + "/cancel")}>
              Cancel run
            </button>
          )}
          {r.status === "FAILED" && (
            <button className="primary" disabled={busy} onClick={() => act(path + "/retry")}>
              Retry failed steps
            </button>
          )}
        </div>
        {r.report && (
          <>
            <h3>Saved report</h3>
            <pre>{r.report}</pre>
            {r.email_requested ? (
              <button className="outline" onClick={() => go("approvals")}>
                Email review requested · Open Approvals
              </button>
            ) : workspace.google.connected ? (
              <form
                className="wf-buttons"
                onSubmit={(e) => {
                  e.preventDefault();
                  act(path + "/email", {
                    recipient: new FormData(e.currentTarget).get("recipient"),
                  });
                }}
              >
                <input
                  aria-label="Report recipient"
                  required
                  name="recipient"
                  type="email"
                  placeholder="Recipient email"
                />
                <button disabled={busy} className="outline">
                  Prepare email for approval
                </button>
                <small>First 3,500 characters only. Review in Approvals before sending.</small>
              </form>
            ) : (
              <small>Connect Google in Settings to request an email notification.</small>
            )}
          </>
        )}
      </div>
      <div className="wf-path">
        {r.steps.map((s, i) => (
          <details className="box" key={i}>
            <summary>
              {i + 1} · {data.tools[s.tool]} · {s.status.replaceAll("_", " ")}{" "}
              {s.available === false && "· Source unavailable"}
            </summary>
            <small>
              {s.tool} · {s.attempts} attempts · {s.ms} ms ·{" "}
              {r.spec.steps[i].after.length
                ? "After " + r.spec.steps[i].after.map((j) => j + 1).join(", ")
                : "Independent"}
            </small>
            {s.result && <pre>{s.result.summary}</pre>}
            {s.result?.sources.map((ref, j) => (
              <div key={j}>
                {ref.document_id ? (
                  <button
                    className="outline"
                    onClick={() => {
                      sessionStorage.setItem(
                        "knowledge-source",
                        ref.document_id + "/" + ref.record_id,
                      );
                      go("knowledge");
                    }}
                  >
                    {ref.label}
                  </button>
                ) : /^https?:\/\//i.test(ref.url) ? (
                  <a href={ref.url} target="_blank" rel="noreferrer">
                    {ref.label} ↗
                  </a>
                ) : (
                  ref.label
                )}
              </div>
            ))}
            {s.history.map((h, j) => (
              <p key={j}>
                {clock(h.at, user.timezone)} · {h.error}
              </p>
            ))}
            {r.approvals
              .filter((a) => a.step === i)
              .map((a) => (
                <p key={a.fingerprint}>
                  {a.action} · {a.status}
                </p>
              ))}
          </details>
        ))}
      </div>
    </div>
  );
}
