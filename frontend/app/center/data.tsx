"use client";

import { createContext, useContext } from "react";
import type { Profile } from "../api";
import {
  LayoutGrid,
  BookOpenCheck,
  BriefcaseBusiness,
  GraduationCap,
  Landmark,
  CodeXml,
  Library,
  BookOpenText,
  Inbox,
  CalendarDays,
  ShieldCheck,
  ScrollText,
  Settings2,
  ListTodo,
  Workflow,
  Sparkles,
} from "lucide-react";

export const modules = {
  overview: ["Overview", LayoutGrid],
  chat: ["Assistant", Sparkles],
  tasks: ["Tasks", ListTodo],
  workflows: ["Workflows", Workflow],
  career: ["Career Intelligence", BriefcaseBusiness],
  exams: ["Exam Hub", BookOpenCheck],
  gate: ["GATE Preparation", GraduationCap],
  rbi: ["RBI Intelligence", Landmark],
  developer: ["Developer Intelligence", CodeXml],
  research: ["Research Library", Library],
  knowledge: ["Knowledge Intelligence", BookOpenText],
  inbox: ["Inbox", Inbox],
  calendar: ["Calendar", CalendarDays],
  approvals: ["Approvals", ShieldCheck],
  audit: ["Audit Logs", ScrollText],
  settings: ["Settings", Settings2],
} as const;
export type Tab = keyof typeof modules;
export const tabs = Object.keys(modules) as Tab[];
export const categories = ["Personal", "Career", "GATE", "RBI", "Development", "Research"];
export const topics = [
  "Monetary policy",
  "RBI announcement",
  "Banking",
  "IMF",
  "World Bank",
  "Indian economy",
  "International finance",
];
export const sourceCategories = ["General", "Technology", "GATE", ...topics];

export type Prefs = {
  exam_country?: string;
  disabled_agents:string[];
  allow_model:boolean;
  theme: "light" | "dark";
  target: number;
  skills: string;
  passages: number;
  deadlines: boolean;
  approvals: boolean;
};
type Row = { id: string; title: string; created_at: string };
export type Task = Row & { due_date: string | null; category: string; completed: boolean };
export type Job = Row & {
  company: string;
  location: string;
  mode: string;
  experience: string;
  skills: string;
  url: string;
  description: string;
  status: string;
  notes: string;
};
export type Entry = Row & {
  test_time?:string;
  subject: string;
  day: string;
  kind: string;
  completed: boolean;
  minutes: number;
  questions: number;
  correct: number;
};
export type Source = Row & {
  category: string;
  source: string;
  url: string;
  kind: string;
  published: string | null;
  notes: string;
  tags: string;
  saved: boolean;
};
export type Project = Row & { url: string; documentation: string; stack: string; progress: number };
export type EventRow = { id: string; created_at: string; event: string; target_id: string | null };
export type Review = {
  id: string;
  status: string;
  action: string;
  expires_at: string;
  snapshot: { id: string; title: string }[];
  created_at: string;
  decided_at: string | null;
};
export type Data = {
  system: import("./system").System;
  github_connected: boolean;
  github_alerts: number;
  workflow_alerts: number;
  finance_alerts: number;
  google: import("./google").Google;
  preferences: Prefs;
  today: string;
  tasks: Task[];
  jobs: Job[];
  study: Entry[];
  sources: Source[];
  projects: Project[];
  approvals: Review[];
  assistant_reviews: string[];
  activity: EventRow[];
  reports: (Row & { body: string })[];
  agents: { key: string; description: string; enabled: boolean }[];
};
export type Section = "tasks" | "jobs" | "study" | "sources" | "projects";
export type Edit = {
  section: Section;
  item?: Task | Job | Entry | Source | Project;
  defaults?: Record<string, string>;
};
export type Center = {
  data: Data;
  user: Profile;
  go: (tab: Tab) => void;
  edit: (value: Edit) => void;
  run: (path: string, method: string, body?: object) => Promise<boolean>;
  busy: boolean;
  search: string;
  setSearch: (value: string) => void;
};
export const Context = createContext<Center | null>(null);
export function useCenter() {
  const value = useContext(Context);
  if (!value) throw Error("No active workspace");
  return value;
}
export function dayOffset(day: string, offset: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function pretty(
  day: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
}
export function clock(time: string, zone: string) {
  return new Date(time).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
  });
}
export function matches(query: string, ...fields: string[]) {
  return fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
}
export function dueItems(data: Data) {
  return [
    ...data.tasks.flatMap((t) =>
      !t.completed && t.due_date
        ? [{ id: t.id, day: t.due_date, title: t.title, group: t.category, tab: "tasks" as const }]
        : [],
    ),
    ...data.study
      .filter((s) => !s.completed)
      .map((s) => ({
        id: s.id,
        day: s.day,
        title: s.title,
        group: s.subject,
        tab: s.subject.startsWith("Exam · ") ? ("exams" as const) : ("gate" as const),
      })),
  ].sort((a, b) => a.day.localeCompare(b.day));
}
export function minutes(data: Data, day: string) {
  return data.study.filter((s) => s.completed && s.day === day).reduce((a, b) => a + b.minutes, 0);
}
export function pending(data: Data) {
  return data.approvals.filter((r) => r.status === "pending");
}
export function rbi(data: Data) {
  return data.sources.filter((s) => topics.includes(s.category));
}
export function eventLabel(event: string) {
  const [name, verb] = event.split(".");
  const noun: Record<string, string> = {
    opportunities: "Opportunity",
    bookmarks: "Reference",
    projects: "Project",
    study_entries: "Study entry",
    session: "Session",
    task: "Task",
    profile: "Profile",
    login: "Sign-in",
    account: "Account",
    password: "Password",
    approval: "Approval",
    preferences: "Preferences",
    chat: "Assistant run",
  };
  return (noun[name] || name) + " " + (verb || "").replaceAll("_", " ");
}
