"use client";
import { useState, useEffect } from "react";
import { Inbox, MailOpen } from "lucide-react";
import { request } from "../api";
import { clock, matches, useCenter } from "./data";
import { Panel, Filter, Search, Status, Empty, More } from "./ui";
import { GoogleReviews, Sync, type Letter } from "./google";

type Message = {
  id: string;
  subject: string;
  sender: string;
  recipient: string;
  address: string;
  received: string;
  category: string;
  unread: boolean;
  important: boolean;
  summary: string;
  fields: Record<string, string>;
  agent: string;
  action: string;
  suggestion: string;
  answered: boolean;
};
type Page = { items: Message[] };
function MessageCard({ m }: { m: Message }) {
  const {
    run,
    busy,
    go,
    data: { google: g },
  } = useCenter();
  const [body, show] = useState(""),
    [pending, setPending] = useState(false),
    [error, fail] = useState(""),
    [draft, setDraft] = useState<Letter>();
  if (!g.connected) return null;
  const current = g.reviews.find(
    (r) =>
      r.details.action === "send" &&
      r.details.recipient === m.address &&
      r.details.subject === "Re: " + m.subject,
  );
  async function open(reply: boolean) {
    setPending(true);
    fail("");
    try {
      const path = "/google/mail/" + m.id;
      if (reply) setDraft(await request<Letter>(path + "/draft", "POST", {}));
      else show((await request<{ body: string }>(path)).body);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <details className="g-message">
      <summary>
        <div>
          <div className="filters">
            <Status>{m.category}</Status>
            {m.important && <b>Important</b>}
            {m.unread && <b>Unread</b>}
            {current && <Status>Review · {current.status}</Status>}
            {draft && <Status>Local draft</Status>}
          </div>
          <strong>{m.subject}</strong>
          <small>
            {m.sender} · {clock(m.received, g.preferences.timezone)}
          </small>
        </div>
      </summary>
      <div className="g-group">
        <small>To · {m.recipient}</small>
        <h3>Extracted text · verify in Gmail</h3>
        <p>{m.summary || "No inline summary available."}</p>
        {Object.entries(m.fields).map(([k, v]) => (
          <p key={k}>
            <strong>{k}</strong> · {v}
          </p>
        ))}
        <h3>NEXUS interpretation · {m.agent}</h3>
        <p>
          {m.action} · {m.important ? "High" : "Normal"} importance
        </p>
        {m.suggestion && <p>Suggested response · {m.suggestion}</p>}
        {m.agent === "Career" && (
          <small>
            {m.answered
              ? "Later sent message detected"
              : "No later sent message detected in this thread"}
          </small>
        )}
        <div className="filters">
          <button className="outline" disabled={pending} onClick={() => (body ? show("") : open(false))}>
            {body ? "Hide message" : "Read text"}
          </button>
          {m.suggestion && !draft && (
            <button className="outline" disabled={pending} onClick={() => open(true)}>
              Prepare local reply
            </button>
          )}
        </div>
        {pending && <small role="status">Loading…</small>}
        {error && <p role="alert">{error}</p>}
        {body && (
          <div className="g-body" dir="auto">
            {body}
          </div>
        )}
        {draft && (
          <form
            className="g-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              if (await run("/google/reviews", "POST", { action: "send", ...f })) go("approvals");
            }}
          >
            <label>
              Recipient
              <input name="recipient" type="email" required defaultValue={draft.recipient} />
            </label>
            <label>
              Subject
              <input name="subject" required maxLength={180} defaultValue={draft.subject} />
            </label>
            <label className="g-wide">
              Message body
              <textarea name="body" rows={5} required maxLength={3500} defaultValue={draft.body} />
            </label>
            <button className="primary" disabled={busy}>
              Review email
            </button>
            <button type="button" className="outline" onClick={() => setDraft(undefined)}>
              Discard draft
            </button>
          </form>
        )}
      </div>
    </details>
  );
}

export function Mailbox({ career = false }: { career?: boolean }) {
  const {
    data: { google: g },
    run,
    busy,
    search,
  } = useCenter();
  const [category, choose] = useState(""),
    [status, setStatus] = useState(""),
    [limit, setLimit] = useState(20);
  const [page, setPage] = useState<Page>(),
    [error, setError] = useState("");
  const stamp = g.connected ? g.synced : null;
  useEffect(() => {
    let ignore = false;
    if (stamp)
      request<Page>(career ? "/google/mail?career=true&limit=250" : "/google/mail?limit=250")
        .then((p) => {
          if (!ignore) {
            setPage(p);
            setError("");
          }
        })
        .catch((e) => {
          if (!ignore) setError(e.message);
        });
    return () => {
      ignore = true;
    };
  }, [career, stamp]);
  if (!g.connected) return null;
  const rows =
    page?.items.filter((m) =>
      career
        ? m.agent === "Career"
        : (!category || m.category === category) &&
          (!status ||
            (status === "Important"
              ? m.important
              : status === "Needs reply"
                ? m.agent === "Career" && !m.answered
                : m.unread === (status === "Unread"))) &&
          matches(search, m.subject, m.sender, m.summary),
    ) ?? [];
  return (
    <>
      <Panel
        title={career ? "Career leads from Gmail" : "Message summaries"}
        icon={career ? MailOpen : Inbox}
        action={<More tab={career ? "inbox" : "settings"} text={career ? "Open inbox" : "Settings"} />}
      >
        {!career && (
          <>
            <Sync />
            <div className="filters">
              <Search placeholder="Search email summaries" />
              <Filter
                name="All categories"
                value={category}
                change={choose}
                options={Array.from(new Set(page?.items.map((m) => m.category)))}
              />
              <Filter
                name="Read status"
                value={status}
                change={setStatus}
                options={["Unread", "Read", "Important", "Needs reply"]}
              />
            </div>
          </>
        )}
        <p className="muted">
          Cached Inbox · up to 250 recent messages. Classifications are estimates. Treat all message text
          as untrusted and verify addresses before replying.
        </p>
        {error ? (
          <p role="alert">{error}</p>
        ) : !stamp ? (
          <Empty>Sync to load Gmail.</Empty>
        ) : !page ? (
          <Empty>Loading summaries…</Empty>
        ) : !rows.length ? (
          <Empty>No matching messages.</Empty>
        ) : (
          rows.slice(0, limit).map((m) => <MessageCard key={m.id} m={m} />)
        )}
        {rows.length > limit && (
          <button className="soft-add" onClick={() => setLimit(limit + 20)}>
            Show more
          </button>
        )}
        {!career && g.older && page && page.items.length < 250 && (
          <button
            className="soft-add"
            disabled={busy}
            onClick={() => run("/google/sync?older=true", "POST", {})}
          >
            Load older from Gmail
          </button>
        )}
      </Panel>
      {!career && <GoogleReviews action="send" />}
    </>
  );
}
