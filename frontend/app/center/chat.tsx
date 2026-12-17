"use client";

import { EventForm, type Appointment } from "./google";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  History,
  Plus,
  Sparkles,
  Square,
  Waypoints,
  ShieldCheck,
} from "lucide-react";
import { request } from "../api";
import { clock, useCenter, type Review } from "./data";
import { LinkOut, Status, Title } from "./ui";

type Thread = { id: string; title: string; updated_at: string };
type Catalog = {
  provider: string | null;
  model: string | null;
  tools: Record<string, { agent: string; description: string; available: boolean }>;
};
type Evidence = {
  record_id: string;
  document_id?: string | null;
  label: string;
  url: string;
  published: string;
};
type Step = {
  agent: string;
  tool: string;
  description: string;
  depends_on: string[];
  attempts: number;
  status: string;
  error: string;
  result: {
    practice?: object | null;
    finance?: object | null;
    event?: Appointment | null;
    summary: string;
    sources: Evidence[];
  } | null;
};
type Run = {
  id: string;
  conversation_id: string;
  instruction: string;
  status: string;
  created_at: string;
  approval: Review | null;
  trace: {
    answer: string;
    steps: Step[];
    warning: string;
    provider: string;
    model: string;
    input_tokens: number | null;
    output_tokens: number | null;
    estimated_usd: number | null;
    provider_attempts: number;
  };
};
const examples = [
  "Prepare tomorrow’s priorities",
  "Create today's GATE study plan",
  "Find suitable jobs and prepare an application strategy",
  "Review my projects and coding tasks",
];
const active = (run?: Run) => run?.status === "queued" || run?.status === "running";
const history = (id: string, offset = 0) =>
  request<Run[]>("/chat/conversations/" + id + "/messages?offset=" + offset);

function Exchange({ run }: { run: Run }) {
  const { user, go, busy, run: execute } = useCenter();
  const trace = run.trace;
  const names = Array.from(new Set(trace.steps.map((s) => s.agent)));
  const sources = Array.from(
    new Map(trace.steps.flatMap((s) => s.result?.sources ?? []).map((s) => [s.record_id, s])).values(),
  );
  return (
    <article className="exchange">
      <div className="question">
        <small>You · {clock(run.created_at, user.timezone)}</small>
        <p>{run.instruction}</p>
      </div>
      <div className="reply">
        <div className="reply-heading">
          <Sparkles size={16} />
          NEXUS <Status>{run.status}</Status>
          {names.map((name) => (
            <span className="agent-name" key={name}>
              {name === "gate" || name === "rbi" ? name.toUpperCase() : name}
            </span>
          ))}
        </div>
        {!!trace.steps.length && (
          <details open={active(run)}>
            <summary>
              Execution plan · {trace.steps.length} {trace.steps.length === 1 ? "step" : "steps"}
            </summary>
            {trace.steps.map((s) => (
              <div key={s.tool} className="step">
                <Waypoints size={15} />
                <div>
                  <b>{s.tool}</b> · {s.status}
                  <small>{s.description}</small>
                  {s.depends_on.length > 0 && <small>After {s.depends_on.join(", ")}</small>}
                  {s.attempts > 0 && <small>Attempts · {s.attempts}</small>}
                  {s.error && <small>{s.error}</small>}
                </div>
              </div>
            ))}
          </details>
        )}
        {trace.warning && <p className="muted">{trace.warning}</p>}
        <p className="answer">{active(run) ? "Working on your request…" : trace.answer}</p>
        {trace.steps.map((s) => s.result?.event && <EventForm key={s.tool} initial={s.result.event} />)}
        {trace.steps.map(
          (s) =>
            s.result?.finance && (
              <button
                className="primary"
                key={s.tool}
                disabled={busy}
                onClick={async () => {
                  if (s.result?.finance && (await execute("/rbi/practice", "POST", s.result.finance)))
                    go("rbi");
                }}
              >
                Prepare Grade B practice
              </button>
            ),
        )}
        {trace.steps.map(
          (s) =>
            s.result?.practice && (
              <button
                key={s.tool}
                className="primary"
                disabled={busy}
                onClick={async () => {
                  if (s.result?.practice && (await execute("/gate/sessions", "POST", s.result.practice)))
                    go("gate");
                }}
              >
                Start GATE practice
              </button>
            ),
        )}
        {trace.steps.some((s) => s.tool === "email.draft" && s.result) && (
          <button className="outline" onClick={() => go("inbox")}>
            Review replies in Inbox
          </button>
        )}
        {sources.length > 0 && (
          <details>
            <summary>Workspace sources · {sources.length}</summary>
            {sources.map((s) => (
              <div key={s.record_id} className="record">
                <span>
                  {s.label} {s.published && " · " + s.published}
                </span>
                {s.url && <LinkOut url={s.url}>Open</LinkOut>}
                {s.document_id && (
                  <button
                    className="more"
                    onClick={() => {
                      sessionStorage.setItem("knowledge-source", s.document_id + "/" + s.record_id);
                      go("knowledge");
                    }}
                  >
                    Inspect passage
                  </button>
                )}
              </div>
            ))}
          </details>
        )}
        {run.approval && (
          <div className="review-card">
            <strong>Completed task deletion · {run.approval.status}</strong>
            <small>
              High risk · {run.approval.snapshot.length} tasks · Expires{" "}
              {clock(run.approval.expires_at, user.timezone)}
            </small>
            <button className="more" onClick={() => go("approvals")}>
              <ShieldCheck size={16} />
              Open Approvals
            </button>
          </div>
        )}
        {trace.provider_attempts > 0 && (
          <small>
            {trace.provider} · {trace.model} · {trace.provider_attempts} routing attempts
            {trace.input_tokens !== null && " · " + trace.input_tokens + " input tokens"}
            {trace.output_tokens !== null && " · " + trace.output_tokens + " output tokens"}
            {trace.estimated_usd !== null && " · Estimated $" + trace.estimated_usd.toFixed(6)}
          </small>
        )}
      </div>
    </article>
  );
}

export default function Chat({ refresh }: { refresh: () => Promise<void> }) {
  const { data } = useCenter();
  const [catalog, setCatalog] = useState<Catalog>();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [current, select] = useState<string>();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [older, setOlder] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [agent, choose] = useState("");
  const [useModel, allow] = useState(false);
  const [retry, setRetry] = useState(0);
  const key = useRef<{ body: string; id: string } | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = runs.at(-1);
  const running = active(last) ? last?.id : undefined;
  const busy = loading || !!running;
  const sync = useEffectEvent(() => {
    void refresh();
  });

  useEffect(() => {
    let ignore = false;
    Promise.all([request<Thread[]>("/chat/conversations"), request<Catalog>("/chat/agents")])
      .then(async ([list, spec]) => {
        const first = list[0]?.id;
        const entries = first ? await history(first) : [];
        if (ignore) return;
        setCatalog(spec);
        setThreads(list);
        setMore(list.length === 50);
        select(first);
        setRuns(entries);
        setOlder(entries.length === 25);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [retry]);

  useEffect(() => {
    if (!running) return;
    let stop = false;
    let timer = setTimeout(poll, 400);
    async function poll() {
      try {
        const next = await request<Run>("/chat/runs/" + running);
        if (stop) return;
        setRuns((items) => items.map((r) => (r.id === next.id && active(r) ? next : r)));
        setError("");
        if (!active(next)) {
          sync();
          return;
        }
      } catch (e) {
        if (!stop) setError((e as Error).message);
      }
      if (!stop) timer = setTimeout(poll, 1600);
    }
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [running]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [last?.id, last?.status]);

  async function perform(fn: () => Promise<void>) {
    setError("");
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  function open(id?: string) {
    void perform(async () => {
      const entries = id ? await history(id) : [];
      select(id);
      setRuns(entries);
      setOlder(entries.length === 25);
      setDraft("");
      allow(false);
      choose("");
    });
  }
  async function send() {
    if (!draft.trim() || busy) return;
    const fields = {
      conversation_id: current,
      instruction: draft.trim(),
      agent: agent || null,
      use_model: useModel && !agent,
    };
    const body = JSON.stringify(fields);
    if (key.current?.body !== body) key.current = { body, id: crypto.randomUUID() };
    const request_id = key.current.id;
    await perform(async () => {
      const next = await request<Run>("/chat/messages", "POST", { ...fields, request_id });
      key.current = null;
      setRuns((items) => [...items.filter((i) => i.id !== next.id), next]);
      select(next.conversation_id);
      setDraft("");
      allow(false);
      setThreads((items) => [
        items.find((t) => t.id === next.conversation_id) ?? {
          id: next.conversation_id,
          title: next.instruction.slice(0, 80),
          updated_at: next.created_at,
        },
        ...items.filter((t) => t.id !== next.conversation_id),
      ]);
    });
  }

  return (
    <div className="stack">
      <Title
        name="Assistant"
        description="Plan work across your private workspace. Ask about study, career, research or deadlines."
      />
      <div className="chat-layout">
        <section className="box thread-list">
          <button className="primary" disabled={busy} onClick={() => open()}>
            <Plus />
            New conversation
          </button>
          <h2>
            <History />
            History
          </h2>
          {!threads.length && !loading && <small>Your conversations will appear here.</small>}
          <div className="threads">
            {threads.map((t) => (
              <button
                key={t.id}
                aria-pressed={current === t.id}
                disabled={busy}
                onClick={() => open(t.id)}
              >
                {t.title}
              </button>
            ))}
            {more && (
              <button
                disabled={busy}
                onClick={() =>
                  perform(async () => {
                    const list = await request<Thread[]>("/chat/conversations?offset=" + threads.length);
                    setThreads([...threads, ...list]);
                    setMore(list.length === 50);
                  })
                }
              >
                Load earlier conversations
              </button>
            )}
          </div>
        </section>
        <section className="box chat-panel">
          <div ref={log} className="chat-log" role="log" aria-label="Conversation" tabIndex={0}>
            {older && current && (
              <button
                className="more"
                disabled={busy}
                onClick={() =>
                  perform(async () => {
                    const list = await history(current, runs.length);
                    setRuns([...list, ...runs]);
                    setOlder(list.length === 25);
                  })
                }
              >
                Earlier messages
              </button>
            )}
            {!runs.length && loading && <p role="status">Loading conversation…</p>}
            {!runs.length && !loading && catalog && (
              <div className="chat-start">
                <span className="tile green">
                  <Sparkles />
                </span>
                <h2>What would you like to work on?</h2>
                <p className="muted">Try a local plan or combine several agents in one request.</p>
                <div className="suggestions">
                  {examples.map((q) => (
                    <button key={q} onClick={() => setDraft(q)}>
                      {q}
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {runs.map((r) => (
              <Exchange key={r.id} run={r} />
            ))}
          </div>
          {error && (
            <div className="warning" role="alert">
              {error}
              {!catalog && (
                <button
                  onClick={() => {
                    setLoading(true);
                    setError("");
                    setRetry(retry + 1);
                  }}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <textarea
              rows={2}
              aria-label="Instruction"
              placeholder="Ask NEXUS to plan or review…"
              maxLength={3000}
              value={draft}
              disabled={!catalog || busy}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className="row">
              <select
                aria-label="Choose agent"
                value={agent}
                disabled={busy}
                onChange={(e) => {
                  choose(e.target.value);
                  allow(false);
                }}
              >
                <option value="">Auto route</option>
                {data.agents.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.key}
                    {a.enabled ? "" : " · disconnected"}
                  </option>
                ))}
              </select>
              {running ? (
                <button
                  type="button"
                  className="outline"
                  disabled={loading}
                  onClick={() =>
                    perform(async () => {
                      const next = await request<Run>("/chat/runs/" + running + "/cancel", "POST");
                      setRuns((items) => items.map((r) => (r.id === running ? next : r)));
                      void refresh();
                    })
                  }
                >
                  <Square />
                  Cancel run
                </button>
              ) : (
                <button className="primary" disabled={!catalog || busy || !draft.trim()}>
                  <ArrowUp />
                  Send
                </button>
              )}
            </div>
          </form>
          {catalog?.provider && !agent && (
            <label className="toggle-field">
              <input
                type="checkbox"
                checked={useModel}
                disabled={busy}
                onChange={(e) => allow(e.target.checked)}
              />
              Allow {catalog.provider} ({catalog.model}) to read this instruction if local routing is
              unclear.
            </label>
          )}
          <small>Messages are saved in your account. Keep passwords and API keys out of chat.</small>
        </section>
      </div>
    </div>
  );
}
