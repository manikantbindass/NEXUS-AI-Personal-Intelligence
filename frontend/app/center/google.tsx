"use client";
import { useState } from "react";
import { CalendarDays, ShieldCheck, RefreshCw, Sunrise, Link2 } from "lucide-react";
import { request } from "../api";
import { clock, useCenter } from "./data";
import { Panel, Status, More, Empty } from "./ui";

type Slot = { start: string; end: string; timezone: string };
export type Appointment = Slot & {
  action: "create";
  title: string;
  location: string;
  description: string;
};
export type Letter = { action: "send"; recipient: string; subject: string; body: string };
type Schedule = {
  id: string;
  title: string;
  location: string;
  start: string;
  end: string;
  all_day: boolean;
  conflict: boolean;
};
type Review = {
  id: string;
  account: string;
  details: Letter | Appointment;
  status: string;
  expires: string;
  fingerprint: string;
};
type Brief = {
  date: string;
  total: number;
  important: string[];
  unread: number;
  pending: number;
  today: Schedule[];
  interviews: Schedule[];
  deadlines: string[];
  conflicts: number;
  slots: Slot[];
  priority: string;
  highlights: string[];
};
export type Google = { configured: boolean } & (
  | { connected: false }
  | {
      connected: true;
      email: string;
      permissions: string[];
      preferences: {
        timezone: string;
        start: number;
        end: number;
        interval: number;
        briefing_time: string;
      };
      synced: string | null;
      next_run: string | null;
      failure: string | null;
      catching_up: boolean;
      older: boolean;
      briefing: Brief | null;
      morning: Brief | null;
      events: Schedule[];
      calendar_current: boolean;
      slots: Slot[];
      reviews: Review[];
    }
);

export function Connect({ review }: { review?: Review }) {
  const {
    data: { google: g },
  } = useCenter();
  const [error, setError] = useState(""),
    [waiting, setWaiting] = useState(false);
  return (
    <div className="g-group">
      <button
        className="outline"
        disabled={!g.configured || waiting}
        onClick={async () => {
          setWaiting(true);
          try {
            const { url } = await request<{ url: string }>("/google/connect", "POST", {
              review: review?.id,
            });
            if (new URL(url).origin !== "https://accounts.google.com")
              throw Error("Invalid authorization URL.");
            window.location.assign(url);
          } catch (e) {
            setError((e as Error).message);
            setWaiting(false);
          }
        }}
      >
        <Link2 size={16} />
        {waiting
          ? "Connecting…"
          : review
            ? review.details.action === "send"
              ? "Grant Gmail send permission"
              : "Grant Calendar write permission"
            : g.connected
              ? "Reconnect read-only"
              : "Connect Google"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function Sync() {
  const {
    data: { google: g },
    go,
    run,
    busy,
  } = useCenter();
  if (!g.connected)
    return (
      <button className="outline" onClick={() => go("settings")}>
        Google settings
      </button>
    );
  return (
    <div className="g-group">
      <div className="filters">
        <Status>{g.email}</Status>
        <small>
          {g.synced
            ? "Last sync · " + clock(g.synced, g.preferences.timezone)
            : "Waiting for first sync"}
        </small>
        <button className="outline" disabled={busy} onClick={() => run("/google/sync", "POST", {})}>
          <RefreshCw size={15} />
          {busy ? "Working…" : g.catching_up ? "Continue sync" : "Sync now"}
        </button>
      </div>
      {g.failure && <p role="alert">{g.failure} Cached data may be outdated.</p>}
    </div>
  );
}

export function GoogleSettings() {
  const {
    data: { google: g },
    run,
    busy,
  } = useCenter();
  const [saved, setSaved] = useState(false);
  const result = new URLSearchParams(window.location.search).get("google");
  return (
    <Panel title="Google workspace" icon={Link2}>
      <div className="g-group">
        <div className="filters">
          <Status>{g.connected ? "Google linked" : "Disconnected"}</Status>
          <strong>Gmail · Google Calendar</strong>
        </div>
        {result === "denied" && <p role="alert">Google access was declined.</p>}
        {result === "failed" && (
          <p role="alert">Authorization failed. Check permissions and use the same Google account.</p>
        )}
        {!g.configured && (
          <p className="muted">
            Set up the Google web client in your local .env and restart the API. See the Google setup
            guide in the repository.
          </p>
        )}
        <p className="muted">
          Start with read-only access to Gmail and calendars you own. NEXUS reads your Inbox and primary
          calendar. Drafts stay local. Sending or adding events requires additional consent and a
          separate approval.
        </p>
        <Connect />
        {g.connected && (
          <>
            <Sync />
            {g.reviews.some((r) => r.status === "pending") && (
              <More tab="approvals" text="Return to pending Google reviews" />
            )}
            <div className="filters">
              Enabled permissions · Read{" "}
              {g.permissions.map((k) => (
                <Status key={k}>{k === "send" ? "Gmail send" : "Calendar write"}</Status>
              ))}
            </div>
            <form
              className="g-form"
              key={JSON.stringify(g.preferences)}
              onChange={() => setSaved(false)}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setSaved(
                  await run("/google/preferences", "PUT", {
                    interval: Number(f.get("interval")),
                    start: Number(f.get("start")),
                    end: Number(f.get("end")),
                    timezone: f.get("zone"),
                    briefing_time: f.get("time"),
                  }),
                );
              }}
            >
              <label>
                Sync frequency
                <select name="interval" defaultValue={g.preferences.interval}>
                  {[0, 15, 30, 60, 180].map((n) => (
                    <option value={n} key={n}>
                      {n ? "Every " + n + " min" : "Manual only"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Briefing time
                <input type="time" name="time" required defaultValue={g.preferences.briefing_time} />
              </label>
              <label>
                Google display time zone
                <input name="zone" required defaultValue={g.preferences.timezone} />
              </label>
              <label>
                Earliest hour
                <input
                  name="start"
                  type="number"
                  min={0}
                  max={23}
                  required
                  defaultValue={g.preferences.start}
                />
              </label>
              <label>
                Latest hour
                <input
                  name="end"
                  type="number"
                  min={1}
                  max={24}
                  required
                  defaultValue={g.preferences.end}
                />
              </label>
              <button className="primary" disabled={busy}>
                Save Google schedule
              </button>
            </form>
            {saved && <p role="status">Schedule saved. Sync to refresh your calendar.</p>}
            <p className="muted">
              {g.next_run
                ? "Next sync · " + clock(g.next_run, g.preferences.timezone)
                : "No automatic sync scheduled."}{" "}
              Scheduled briefings require the API to be running.
            </p>
            <button
              className="outline"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Revoke Google access and remove cached Google data and reviews?"))
                  void run("/google/disconnect", "DELETE");
              }}
            >
              Disconnect Google
            </button>
          </>
        )}
      </div>
    </Panel>
  );
}

export function GoogleReviews({ action }: { action?: "send" | "create" }) {
  const {
    data: { google: g },
    run,
    busy,
  } = useCenter();
  if (!g.connected) return null;
  const items = g.reviews.filter((r) => !action || r.details.action === action);
  if (!items.length) return null;
  return (
    <Panel title="Google action reviews" icon={ShieldCheck}>
      <div className="g-group">
        {items.map((r) => {
          const send = r.details.action === "send",
            allowed = g.permissions.includes(r.details.action);
          function decide(decision: string) {
            return run("/google/reviews/" + r.id, "POST", { decision, fingerprint: r.fingerprint });
          }
          return (
            <article key={r.id} className="g-review">
              <div className="filters">
                <strong>{send ? "Send email" : "Create primary calendar event"}</strong>
                <Status>{r.status}</Status>
              </div>
              <small>
                {r.account} · Review expires {clock(r.expires, g.preferences.timezone)}{" "}
                {g.preferences.timezone}
              </small>
              <dl>
                {Object.entries(r.details)
                  .filter(([k]) => k !== "action")
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd dir="auto">{v || "—"}</dd>
                    </div>
                  ))}
              </dl>
              {["unknown", "claimed"].includes(r.status) && (
                <p role="alert">Delivery unconfirmed. Check Google before preparing another action.</p>
              )}
              {r.status === "failed" && (
                <p role="alert">Google rejected the action. Check account permissions and sync.</p>
              )}
              {r.status === "pending" && (
                <>
                  {!allowed && (
                    <p className="muted">
                      {send
                        ? "Gmail send lets NEXUS send email on your behalf."
                        : "Google grants edit access to events on calendars you own. NEXUS only creates events on your primary calendar."}{" "}
                      Granting permission leaves this review pending.
                    </p>
                  )}
                  <div className="filters">
                    {allowed ? (
                      <button className="primary" disabled={busy} onClick={() => decide("approve")}>
                        {send ? "Approve and send" : "Approve and create"}
                      </button>
                    ) : (
                      <Connect review={r} />
                    )}
                    <button className="outline" disabled={busy} onClick={() => decide("reject")}>
                      Reject
                    </button>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </Panel>
  );
}

export function EventForm({ initial }: { initial?: Appointment }) {
  const {
    data: { google: g },
    run,
    busy,
    go,
  } = useCenter();
  const [slot, setSlot] = useState<Slot | undefined>(initial);
  if (!g.connected) return null;
  const zone = initial?.timezone ?? g.preferences.timezone;
  return (
    <div className="g-group">
      {!initial && (
        <>
          <p className="muted">Suggested study blocks · {zone} · primary calendar only</p>
          <div className="filters">
            {g.slots.map((s) => (
              <button className="outline" key={s.start} onClick={() => setSlot(s)}>
                {clock(s.start, zone)} – {s.end.slice(11, 16)}
              </button>
            ))}
            {!g.slots.length && (
              <small>
                {g.calendar_current ? "No free hour in this window." : "Sync for current availability."}
              </small>
            )}
          </div>
        </>
      )}
      <form
        className="g-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          if (await run("/google/reviews", "POST", { ...fields, action: "create", timezone: zone }))
            go("approvals");
        }}
      >
        <label>
          Event title
          <input
            name="title"
            maxLength={180}
            required
            defaultValue={initial?.title ?? "GATE study"}
            list="g-activities"
          />
        </label>
        <datalist id="g-activities">
          {[
            "GATE study",
            "RBI Grade B preparation",
            "Job interview",
            "Technical interview",
            "Project development",
            "Coding practice",
            "Application deadline",
            "Personal task",
          ].map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <label>
          Location
          <input name="location" maxLength={300} defaultValue={initial?.location} />
        </label>
        <label>
          Start · {zone}
          <input
            type="datetime-local"
            required
            name="start"
            key={slot?.start}
            defaultValue={slot?.start.slice(0, 16)}
          />
        </label>
        <label>
          End · {zone}
          <input
            type="datetime-local"
            required
            name="end"
            key={slot?.end}
            defaultValue={slot?.end.slice(0, 16)}
          />
        </label>
        <label className="g-wide">
          Description
          <textarea name="description" maxLength={2000} defaultValue={initial?.description} />
        </label>
        <button className="primary" disabled={busy}>
          Prepare event for review
        </button>
      </form>
    </div>
  );
}

export function GoogleCalendar() {
  const {
    data: { google: g },
  } = useCenter();
  if (!g.connected) return null;
  return (
    <>
      <Panel
        title="Primary calendar"
        icon={CalendarDays}
        action={<More tab="settings" text="Settings" />}
      >
        <Sync />
        <div className="g-group">
          {!g.events.length && (
            <Empty>
              {g.calendar_current ? "No events in the next 14 days." : "Sync to load upcoming events."}
            </Empty>
          )}
          {g.events.map((e) => (
            <div key={e.id} className="g-event">
              <strong>{e.title}</strong>
              <span>
                {clock(e.start, g.preferences.timezone)} – {clock(e.end, g.preferences.timezone)}{" "}
                {e.all_day && "· All day, exclusive end"} · {e.location}
              </span>
              {e.conflict && <Status>Conflict</Status>}
            </div>
          ))}
          <EventForm />
        </div>
      </Panel>
      <GoogleReviews action="create" />
    </>
  );
}

export function GoogleBrief() {
  const {
    data: { google: g },
  } = useCenter();
  if (!g.connected) return null;
  const b = g.briefing;
  return (
    <Panel title="Google briefing" icon={Sunrise} action={<More tab="inbox" text="Open inbox" />}>
      <Sync />
      {b && (
        <div className="g-group">
          <div className="g-counts">
            {[
              [b.important.length, "Important today"],
              [b.unread, "Unread important"],
              [b.pending, "Career replies to check"],
              [b.interviews.length, "Interview events"],
            ].map(([n, k]) => (
              <div key={k}>
                <strong>{n}</strong>
                {k}
              </div>
            ))}
          </div>
          <p>
            <b>Suggested priority · </b>
            {b.priority}
          </p>
          <div className="split">
            <div>
              <h3>Inbox · {b.total} today</h3>
              {b.important.slice(0, 4).map((v, i) => (
                <p key={i}>{v}</p>
              ))}
              <h3>Deadline mentions</h3>
              {b.deadlines.slice(0, 5).map((v, i) => (
                <p key={i}>{v}</p>
              ))}
            </div>
            <div>
              <h3>Today · {b.conflicts} conflicting events</h3>
              {!g.calendar_current && <p>Refresh calendar before planning.</p>}
              {b.today.map((e) => (
                <p key={e.id}>
                  {e.start.slice(11, 16)} · {e.title}
                </p>
              ))}
              {b.interviews.map((e) => (
                <p key={e.id}>
                  {clock(e.start, g.preferences.timezone)} · {e.title}
                </p>
              ))}
              <More tab="calendar" text="Open calendar" />
            </div>
          </div>
          {g.morning && (
            <details>
              <summary>Morning snapshot · {g.morning.date}</summary>
              <p>
                {g.morning.priority} · {g.morning.total} emails · {g.morning.conflicts} conflicts
              </p>
              {[
                ...g.morning.highlights,
                ...g.morning.deadlines,
                ...g.morning.today.map((e) => e.start.slice(11, 16) + " · " + e.title),
                ...g.morning.interviews.map((e) => e.start.slice(0, 16) + " · " + e.title),
                ...g.morning.slots.map((s) => "Study · " + s.start.slice(11, 16)),
              ].map((v, i) => (
                <p key={i}>{v}</p>
              ))}
            </details>
          )}
        </div>
      )}
    </Panel>
  );
}
