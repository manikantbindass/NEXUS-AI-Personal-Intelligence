"use client";

import { GoogleBrief } from "./google";
import {SystemOverview} from "./system";

import {
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarClock,
  CheckCheck,
  CircleCheck,
  Clock3,
  CodeXml,
  GraduationCap,
  Landmark,
  ListTodo,
  Plus,
  ShieldCheck,
  Sunrise,
  Activity,
  FileText,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  clock,
  dayOffset,
  dueItems,
  eventLabel,
  minutes,
  pending,
  pretty,
  rbi,
  useCenter,
} from "./data";
import { Empty, More, Panel } from "./ui";
import { Landscape } from "./landscape";
import { TaskRow } from "../tasks";

export function StudyTrend() {
  const { data } = useCenter();
  const points = Array.from({ length: 7 }, (_, i) => {
    const day = dayOffset(data.today, i - 6);
    return { day: pretty(day, { weekday: "short" }), minutes: minutes(data, day) };
  });
  const total = points.reduce((n, x) => n + x.minutes, 0);
  return (
    <div>
      <div className="trend-meta">
        <strong>
          {Math.floor(total / 60)}h {total % 60}m
        </strong>
        <span>Last 7 days</span>
      </div>
      <div
        className="chart"
        role="img"
        aria-label={points.map((x) => x.day + " " + x.minutes + " minutes").join(", ")}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="study" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--lime)" stopOpacity=".4" />
                <stop offset="1" stopColor="var(--lime)" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--line)" vertical={false} strokeDasharray="3 4" />
            <XAxis
              dataKey="day"
              interval={0}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              dy={5}
            />
            <YAxis
              width={36}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--muted)", fontSize: 10 }}
              domain={[0, (max: number) => Math.max(max, 60)]}
              tickCount={4}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--line)",
                borderRadius: 10,
              }}
              formatter={(v) => v + " min"}
            />
            <Area
              dataKey="minutes"
              type="monotone"
              fill="url(#study)"
              stroke="var(--lime)"
              strokeWidth={2.5}
              isAnimationActive={false}
              dot={{ r: 3, fill: "var(--surface)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function Overview() {
  const { data, user, go, edit } = useCenter();
  const { today, tasks, study, preferences } = data;
  const due = dueItems(data);
  const open = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"));
  const focus = open.filter((t) => !t.due_date || t.due_date <= today);
  const planned = study.filter((s) => !s.completed && s.day === today);
  const reviews = pending(data);
  const dueToday = due.filter((i) => i.day === today).length;
  const enabled = data.agents.filter((a) => a.enabled);
  const metrics = [
    ["Open tasks", open.length, ListTodo, "tasks", "green"],
    ["Study minutes", minutes(data, today), GraduationCap, "gate", "blue"],
    ["Saved references", data.sources.filter((s) => s.saved).length, BookOpen, "research", "gold"],
    [
      "Pending approvals",
        reviews.length + data.system.approvals +
        (data.google.connected ? data.google.reviews.filter((r) => r.status === "pending").length : 0),
      ShieldCheck,
      "approvals",
      "purple",
    ],
  ] as const;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      timeZone: user.timezone,
      hourCycle: "h23",
    }).format(new Date()),
  );
  const greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return (
    <div className="stack">
      <section className="brief">
        <Landscape />
        <div className="brief-text">
          <div className="kicker">
            <Sunrise size={16} />
            Daily briefing
            <span className="min-[801px]:hidden">· {pretty(today)}</span>
          </div>
          <h1>
            Good {greeting}, <span>{user.display_name.split(" ")[0]}.</span>
          </h1>
          <p>
            {dueToday || reviews.length || focus.length
              ? `${focus.length} open ${focus.length === 1 ? "priority" : "priorities"}, ${planned.length} study ${planned.length === 1 ? "session" : "sessions"} left today and ${reviews.length} pending ${reviews.length === 1 ? "approval" : "approvals"}.`
              : "Nothing else due today. Add a priority or plan a study session."}
          </p>
          <div className="actions">
            <button
              className="primary"
              onClick={() => edit({ section: "tasks", defaults: { due_date: today } })}
            >
              <Plus />
              Add task
            </button>
            <button className="outline" onClick={() => go("calendar")}>
              View calendar
              <ArrowUpRight />
            </button>
          </div>
        </div>
      </section>
      <GoogleBrief />
      <div className="metrics">
        {metrics.map(([label, value, Icon, tab, color]) => (
          <button className="metric" key={label} onClick={() => go(tab)}>
            <span className={"tile " + color}>
              <Icon />
            </span>
            <span>
              <small>{label}</small>
              <strong>
                {value}
                {tab === "gate" && <em> / {preferences.target}</em>}
              </strong>
            </span>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
      <SystemOverview />
      <div className="split">
        <Panel title="Today’s priorities" icon={CircleCheck} action={<More tab="tasks" />}>
          {focus.length === 0 ? (
            <Empty icon={CheckCheck}>No open priorities for today.</Empty>
          ) : (
            focus.slice(0, 4).map((t) => <TaskRow task={t} key={t.id} />)
          )}
          <button
            className="soft-add"
            onClick={() => edit({ section: "tasks", defaults: { due_date: today } })}
          >
            <Plus size={16} />
            Add a priority
          </button>
        </Panel>
        <Panel title="Study activity" icon={GraduationCap} action={<More tab="exams" text="Exam Hub" />}>
          <StudyTrend />
        </Panel>
        <Panel title="Upcoming deadlines" icon={CalendarClock} action={<More tab="calendar" />}>
          {due.slice(0, 4).map((i) => (
            <button
              key={i.id}
              className="record"
              onClick={() => {
                const session = i.tab === "exams" && study.find((s) => s.id === i.id);
                if (session) edit({ section: "study", item: session });
                else go(i.tab);
              }}
            >
              <span className={"date-badge" + (i.day < today ? " late" : "")}>{pretty(i.day)}</span>
              <span className="grow">
                {i.title}
                <small>{i.group}</small>
              </span>
              {i.day < today ? "Overdue" : i.day === today ? "Today" : ""}
            </button>
          ))}
          {!due.length && <Empty icon={Clock3}>No deadlines or study sessions scheduled.</Empty>}
        </Panel>
        <Panel title="Recent activity" icon={Activity} action={<More tab="audit" />}>
          {data.activity.slice(0, 4).map((a) => (
            <div className="record" key={a.id}>
              <i className="live-dot" />
              <span className="grow">{eventLabel(a.event)}</span>
              <small>{clock(a.created_at, user.timezone)}</small>
            </div>
          ))}
          {!data.activity.length && <Empty>No recorded activity.</Empty>}
        </Panel>
        <Panel title="Intelligence overview" icon={Landmark}>
          {(
            [
              ["Career opportunities", data.jobs.length + " tracked", BriefcaseBusiness, "career"],
              ["RBI research", rbi(data).length + " references", Landmark, "rbi"],
              ["GitHub activity", data.github_connected ? data.github_alerts+" unread alerts" : "Disconnected", CodeXml, "developer"],
              ["Enabled agents", enabled.map((a) => a.key).join(", ") || "None", Activity, "settings"],
            ] as const
          ).map(([name, value, Icon, tab]) => (
            <button className="record" key={name} onClick={() => go(tab)}>
              <Icon size={17} />
              <span className="grow">{name}</span>
              <small>{value}</small>
            </button>
          ))}
        </Panel>
        <Panel title="Recent reports" icon={FileText} action={<More tab="research" text="Library" />}>
          {data.reports.map((r) => (
            <details key={r.id}>
              <summary>{r.title}</summary>
              {r.body}
            </details>
          ))}
          {!data.reports.length && (
            <Empty icon={FileText}>No reports yet. Saved sources are in your library.</Empty>
          )}
        </Panel>
      </div>
    </div>
  );
}
