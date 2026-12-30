"use client";

import { GoogleCalendar, GoogleSettings, Sync } from "./google";
import { CareerSettings } from "./career/profile";
import { Mailbox } from "./mail";

import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Inbox,
  ShieldCheck,
  Settings2,
  ScrollText,
  PlugZap,
} from "lucide-react";
import { request, type Profile } from "../api";
import Account from "./account";
import {SystemSettings} from "./system";
import { clock, dayOffset, eventLabel, matches, pretty, useCenter, type EventRow } from "./data";
import { Empty, Filter, Offline, Panel, Search, Status, Title } from "./ui";

export function Calendar() {
  const { data, edit, user } = useCenter();
  const [active, setActive] = useState(data.today);
  const [week, setWeek] = useState(true);
  const weekday = (new Date(active + "T12:00Z").getUTCDay() + 6) % 7;
  const days = week ? Array.from({ length: 7 }, (_, i) => dayOffset(active, i - weekday)) : [active];
  const move = (delta: number) => setActive(dayOffset(active, (week ? 7 : 1) * delta));
  return (
    <div className="stack">
      <Title
        name="Calendar"
        description={
          "Local dates · " +
          user.timezone +
          (data.google.connected ? " · Primary calendar · " + data.google.preferences.timezone : "")
        }
        add={{ section: "tasks", defaults: { due_date: active } }}
        label="New deadline"
      />
      <Panel title={pretty(active, { month: "long", year: "numeric" })} icon={CalendarDays}>
        <div className="filters">
          <button className="icon" aria-label="Previous period" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button className="outline" onClick={() => setActive(data.today)}>
            Today
          </button>
          <button className="icon" aria-label="Next period" onClick={() => move(1)}>
            <ChevronRight />
          </button>
          <button className="outline ml-auto" aria-pressed={!week} onClick={() => setWeek(false)}>
            Day
          </button>
          <button className="outline" aria-pressed={week} onClick={() => setWeek(true)}>
            Week
          </button>
        </div>
        <div className={week ? "week" : "single-day"}>
          {days.map((day) => {
            const events = data.google.connected
              ? data.google.events.filter(
                  (e) => e.start.slice(0, 10) <= day && e.end.slice(0, 19) > day + "T00:00:00",
                )
              : [];
            const tasks = data.tasks.filter((t) => t.due_date === day);
            const study = data.study.filter((t) => t.day === day);
            return (
              <div key={day} className={day === data.today ? "day today" : "day"}>
                <button
                  aria-label={"Open " + day}
                  onClick={() => {
                    setActive(day);
                    setWeek(false);
                  }}
                >
                  {pretty(day, { weekday: "short", day: "numeric", month: "short" })}
                </button>
                {tasks.map((t) => (
                  <button
                    className="date-item"
                    key={t.id}
                    onClick={() => edit({ section: "tasks", item: t })}
                  >
                    {t.completed ? "✓ " : ""}
                    {t.title}
                    <small>{t.category}</small>
                  </button>
                ))}
                {study.map((s) => (
                  <button
                    key={s.id}
                    className="date-item study"
                    onClick={() => edit({ section: "study", item: s })}
                  >
                    {s.completed ? "✓ " : ""}
                    {s.title}
                    <small>
                      {s.subject} · {s.minutes}m
                    </small>
                  </button>
                ))}
                {events.map((e) => (
                  <div className="date-item google-date" key={e.id}>
                    {e.title}
                    <small>
                      {e.conflict && "Conflict · "}
                      {e.all_day ? "All day" : e.start.slice(11, 16) + " – " + e.end.slice(11, 16)}
                    </small>
                  </div>
                ))}
                {!tasks.length && !study.length && !events.length && (
                  <small>{data.google.connected ? "No entries" : "Free"}</small>
                )}
                <button
                  className="add-day"
                  aria-label={"Plan study on " + day}
                  onClick={() => edit({ section: "study", defaults: { day } })}
                >
                  + Study
                </button>
              </div>
            );
          })}
        </div>
      </Panel>
      <Panel title="Upcoming events" icon={CalendarDays}>
        {[
          ...data.tasks
            .filter((t) => t.due_date && t.due_date >= data.today && !t.completed)
            .map((t) => ({ id: t.id, title: t.title, day: t.due_date!, kind: t.category })),
          ...data.study.filter((s) => s.day >= data.today && !s.completed),
        ]
          .sort((a, b) => a.day.localeCompare(b.day))
          .slice(0, 8)
          .map((i) => (
            <div key={i.id} className="record">
              {i.title}
              <small>
                {i.kind} · {pretty(i.day)}
              </small>
            </div>
          ))}
        {!data.tasks.some((t) => t.due_date && t.due_date >= data.today && !t.completed) &&
          !data.study.some((s) => s.day >= data.today && !s.completed) && (
            <Empty>No upcoming local events.</Empty>
          )}
      </Panel>
      {data.google.connected ? (
        <GoogleCalendar />
      ) : (
        <Offline>
          Google Calendar is disconnected. External events and proposed calendar changes are unavailable.
        </Offline>
      )}
    </div>
  );
}

export function InboxView() {
  const { data } = useCenter();
  const [category, choose] = useState(""),
    [status, setStatus] = useState("");
  return (
    <div className="stack">
      <Title name="Inbox" description="Email summaries, interview invitations and deadlines." />
      {data.google.connected ? (
        <Mailbox />
      ) : (
        <>
          <Offline>Gmail disconnected. NEXUS has no access to your messages.</Offline>
          <Sync />
          <Panel title="Message summaries" icon={Inbox}>
            <div className="filters">
              <Search placeholder="Search email summaries" />
              <Filter
                name="All categories"
                value={category}
                change={choose}
                options={["Important", "Interviews", "Deadlines", "Academic"]}
              />
              <Filter
                name="Read status"
                value={status}
                change={setStatus}
                options={["Unread", "Read"]}
              />
            </div>
            <Empty icon={Inbox}>Email search and read states require a connected mailbox.</Empty>
          </Panel>
        </>
      )}
    </div>
  );
}

export function Audit() {
  const { data, user, search } = useCenter();
  const [extra, setExtra] = useState<EventRow[]>([]);
  const [end, setEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const events = Array.from(new Map([...data.activity, ...extra].map((a) => [a.id, a])).values());
  const filtered = events.filter((a) =>
    matches(search, a.event, eventLabel(a.event), a.target_id || ""),
  );
  return (
    <div className="stack">
      <Title name="Audit Logs" description={"Activity for your account · " + user.timezone} />
      <Panel title="Event history" icon={ScrollText}>
        <div className="filters">
          <Search placeholder="Filter loaded events or resource IDs" />
        </div>
        {filtered.map((a) => {
          const outcome = a.event.split(".").at(-1);
          return (
            <div key={a.id} className="record audit">
              <span className="grow">
                {eventLabel(a.event)}
                <small>
                  {a.event.startsWith("session.")
                    ? "Session service"
                    : a.event === "login.failed"
                      ? "Sign-in attempt"
                      : "Your account"}{" "}
                  · {a.target_id ?? "Account"}
                </small>
              </span>
              <Status>{outcome}</Status>
              <small>{clock(a.created_at, user.timezone)}</small>
            </div>
          );
        })}
        {!filtered.length && <Empty>No matching events.</Empty>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {data.activity.length === 50 && !end && (
          <button
            className="soft-add"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const next = await request<EventRow[]>("/dashboard/audit?offset=" + events.length);
                setExtra([...extra, ...next]);
                setEnd(next.length < 50);
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Load earlier events
          </button>
        )}
      </Panel>
    </div>
  );
}

export function Settings({ update }: { update: (user: Profile) => Promise<void> }) {
  const { user, data, run, busy } = useCenter();
  const p = data.preferences;
  const [saved, setSaved] = useState(false);
  return (
    <div className="stack">
      <Title name="Settings" description="Manage your profile, account and workspace." />
        <a href="/membership" className="outline w-fit">Membership and trial details →</a>
        <SystemSettings/>
      <GoogleSettings />
      <CareerSettings />
      <Account user={user} update={update} />
      <div className="split">
        <Panel title="Workspace preferences" icon={Settings2}>
          <form
            className="preferences"
            key={JSON.stringify(p)}
            onChange={() => setSaved(false)}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setSaved(
                await run("/dashboard/preferences", "PUT", {
                  theme: f.get("theme"),
                  skills: f.get("skills"),
                  target: Number(f.get("target")),
                  passages: Number(f.get("passages")),
                  deadlines: f.has("deadlines"),
                  approvals: f.has("approvals"),
                }),
              );
            }}
          >
            <label>
              Theme
              <select name="theme" defaultValue={p.theme}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>
            <label>
              Daily study target (minutes)
              <input required name="target" type="number" min="1" max="1440" defaultValue={p.target} />
            </label>
            <label>
              My skills
              <input
                name="skills"
                maxLength={500}
                placeholder="Comma-separated"
                defaultValue={p.skills}
              />
            </label>
            <label>
              Research agent · maximum excerpts
              <input name="passages" type="number" min="1" max="5" required defaultValue={p.passages} />
            </label>
            <label className="toggle-field">
              <input type="checkbox" name="deadlines" defaultChecked={p.deadlines} />
              Due and overdue alerts
            </label>
            <label className="toggle-field">
              <input type="checkbox" name="approvals" defaultChecked={p.approvals} />
              Pending approval alerts
            </label>
            <button className="primary" disabled={busy}>
              Save preferences
            </button>
            {saved && <p role="status">Preferences saved.</p>}
          </form>
        </Panel>
        <div className="stack">
          <Panel title="Connected applications" icon={PlugZap}>
            {["Google Drive", "GitHub"].map((name) => (
              <div key={name} className="record">
                {name}
                <small>{name === "GitHub" && data.github_connected ? "Connected · read only" : "Disconnected"}</small>
              </div>
            ))}
          </Panel>
          <Panel title="Privacy & security" icon={ShieldCheck}>
            <p className="muted">
              A remembered browser stays signed in for up to 30 days. On shared devices, turn off
              “Stay signed in” for a 30-minute session and sign out when finished. Temporary PDF searches
              are transient. Knowledge uploads and selected repository snapshots persist until removed.
            </p>
            <p className="muted mt-3">
              Alert preferences affect the in-app bell only. No external notifications are sent.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
