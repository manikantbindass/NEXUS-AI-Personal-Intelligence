import { GitPullRequest, Activity, BookOpen, Layers, History, ShieldCheck } from "lucide-react";
import { Panel } from "../ui";
import { type Detail, type Act, root, date } from "./types";

export function Evidence({ repo, act, tab }: { repo: Detail; act: Act; tab: string }) {
  const p = repo.snapshot[0],
    url = "https://github.com/" + repo.name,
    path = root + repo.id;
  if (tab === "Alerts")
    return (
      <Panel
        title="Developer alerts"
        action={
          <button className="outline" onClick={() => void act(path + "/read")}>
            Mark all read
          </button>
        }
      >
        {!repo.alert.length && <p>No updates yet.</p>}
        {repo.alert.map((a) => (
          <div className="dev-item" key={a.id_local}>
            <small>
              {a.unread ? "New · " : ""}
              {date(a.created)}
            </small>
            <p>{a.message}</p>
          </div>
        ))}
      </Panel>
    );
  if (!p)
    return (
      <div className="box">
        Sync this repository to see GitHub evidence. You can already plan milestones in Project.
      </div>
    );
  const gaps = (
    <>
      {" "}
      {p.unavailable.length > 0 && (
        <p className="warning">Unavailable or missing · {p.unavailable.join(", ")}</p>
      )}
      <small>Recent sample from GitHub · counts reflect retrieved records only.</small>
    </>
  );
  if (tab === "Actions")
    return (
      <>
        {gaps}
        <div className="split">
          <Panel title="Workflow runs" icon={Activity}>
            {!repo.run.length && <p>No workflow results available.</p>}
            {repo.run.map((r) => (
              <article className="dev-item" key={r.id}>
                <div className="row">
                  <a href={url + "/actions/runs/" + r.id} target="_blank" rel="noreferrer">
                    {r.name} ↗
                  </a>
                  <b className={r.status === "failure" ? "bad" : ""}>{r.status}</b>
                </div>
                <small>
                  {r.branch} · {r.seconds === null ? "Duration pending" : r.seconds + " seconds"}
                  {r.repeated && r.repeated > 1 ? " · " + r.repeated + " failures in sample" : ""}
                </small>
                <p>{r.reason}</p>
              </article>
            ))}
          </Panel>
          <div className="stack">
            <Panel title="Deployments">
              {repo.snapshot[0].deployments.map((d, i) => (
                <p key={i}>
                  {d.name} · {d.state}
                </p>
              ))}
              {!p.deployments.length && <p>No deployment results available.</p>}
            </Panel>
            <Panel title="Dependency alerts" icon={ShieldCheck}>
              {!p.alerts.length && <p>No Dependabot evidence in this sample.</p>}
              {p.alerts.map((a, i) => (
                <article className="dev-item" key={i}>
                  <b>
                    {a.name} · {a.severity}
                  </b>
                  <p>
                    Affected range {a.affected} · First fix {a.patched || "unknown"}
                  </p>
                </article>
              ))}
            </Panel>
          </div>
        </div>
      </>
    );
  if (tab === "Reviews")
    return (
      <>
        {gaps}
        <Panel title="Pull request review" icon={GitPullRequest}>
          <p>
            Local rules inspect added lines. The review encoder suggests checks for matching
            identifiers. Verify each finding in the diff. No code runs and no comments are posted.
          </p>
          {!repo.pull.length && <p>No open pull requests in this sample.</p>}
          {repo.pull.map((pr) => {
            const result = repo.review.find((r) => r.number === pr.number);
            return (
              <article key={pr.number} className="dev-item">
                <div className="row">
                  <a target="_blank" rel="noreferrer" href={url + "/pull/" + pr.number}>
                    #{pr.number} · {pr.title}
                    {pr.draft ? " · Draft" : ""} ↗
                  </a>
                  <button
                    className="outline"
                    onClick={() => void act(path + "/pulls/" + pr.number + "/review")}
                  >
                    Inspect diff
                  </button>
                </div>
                {result && (
                  <>
                    <small>
                      {result.sha.slice(0, 8)} · {result.files} of {result.total} files sampled · up
                      to 60 findings
                    </small>
                    {!result.findings.length && (
                      <p>No matching signals in the inspected patches.</p>
                    )}
                    {result.findings.map((f, i) => (
                      <div className="dev-finding" key={i}>
                        <b>
                          {f.severity} · {f.evidence}
                        </b>
                        <code>
                          {f.file}
                          {f.line ? " · line " + f.line : ""}
                        </code>
                        <p>{f.reason}</p>
                      </div>
                    ))}
                  </>
                )}
              </article>
            );
          })}
        </Panel>
        <Panel title="Issue triage">
          {!repo.issue.length && <p>No open issues in this sample.</p>}
          {repo.issue.map((i) => (
            <article className="dev-item" key={i.number}>
              <a href={url + "/issues/" + i.number} target="_blank" rel="noreferrer">
                #{i.number} · {i.title} ↗
              </a>
              <p>
                {i.category} · Suggested priority {i.priority}
              </p>
              <p>{i.solution}</p>
              {!!i.paths.length && <small>Related paths · {i.paths.join(", ")}</small>}
              {!!i.duplicates.length && <p>Possible duplicate of #{i.duplicates.join(", #")}</p>}
            </article>
          ))}
        </Panel>
      </>
    );
  return (
    <>
      {gaps}
      <div className="split">
        <div className="stack">
          <Panel title="Repository profile" icon={Layers}>
            <p>{p.description || "No description provided."}</p>
            <div className="dev-tags">
              {[...p.languages, ...p.stack].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <p>Default branch · {p.branch}</p>
            <p>Last push · {date(p.activity)}</p>
            <p>Structure · {p.architecture}</p>
            {(["branches", "tags", "releases", "contributors"] as const).map((key) => (
              <p key={key}>
                {key} · {p[key].join(", ") || "None returned"}
              </p>
            ))}
            <details>
              <summary>Browse sampled tree</summary>
              <pre>{p.paths.join("\n")}</pre>
            </details>
            <details>
              <summary>README excerpt</summary>
              <pre>{p.readme || "No readable README returned."}</pre>
            </details>
          </Panel>
          <Panel title="Recent commits" icon={History}>
            {!p.commits.length && <p>No commit evidence available.</p>}
            {p.commits.map((c) => (
              <article key={c.sha} className="dev-item">
                <a href={url + "/commit/" + c.sha} target="_blank" rel="noreferrer">
                  {c.title} ↗
                </a>
                <p>
                  <code>{c.sha}</code> · {date(c.date)}
                </p>
              </article>
            ))}
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Recommended roadmap" icon={BookOpen}>
            <small>
              Based on repository metadata and documentation. Code has not been executed.
            </small>
            {p.roadmap.map((step, i) => (
              <div className="dev-step" key={i}>
                <b>0{i + 1}</b>
                <p>{step}</p>
              </div>
            ))}
            {p.unfinished.map((s, i) => (
              <p key={i}>Possible gap · {s}</p>
            ))}
          </Panel>
          <Panel title="Previous analysis">
            {repo.snapshot.slice(1).map((s) => (
              <p key={s.created}>
                {date(s.created)} · {s.roadmap[0]}
              </p>
            ))}
            {repo.snapshot.length === 1 && (
              <p>Earlier recommendations will appear after the next sync.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
