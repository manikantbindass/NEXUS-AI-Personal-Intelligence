export type NodeSpec = {
  tool: string;
  prompt: string;
  after: number[];
  timeout: number;
  retries: number;
};
export type Schedule = {
  kind: string;
  timezone: string;
  times: string[];
  days: number[];
  month_day: number;
  event: string;
};
export type Spec = {
  name: string;
  description: string;
  schedule: Schedule;
  steps: NodeSpec[];
  parallel: number;
  alerts: boolean;
};
export type Flow = { id: string; version: number; due: string | null; status: string; spec: Spec };
export type Run = {
  id: string;
  name: string;
  flow: string;
  version: number;
  created: string;
  trigger: string;
  status: string;
  duration: number | null;
  reason: string;
  retries: number;
};
export type Review = {
  agent: string;
  action: string;
  reason: string;
  change: string;
  filename: string;
  risk: string;
  expires: string;
  run: string;
  version: number;
  step: number;
  fingerprint: string;
  status: string;
};
type Source = { document_id: string | null; record_id: string; label: string; url: string };
export type Detail = Run & {
  spec: Spec;
  restarts: number;
  email_requested?: boolean;
  report: string;
  approvals: Review[];
  steps: {
    tool: string;
    attempts: number;
    ms: number;
    status: string;
    available?: boolean;
    history: { error: string; at: string }[];
    result?: { summary: string; sources: Source[] };
  }[];
};
export type Overview = {
  flows: Flow[];
  runs: Run[];
  agents: Record<string, { attempts: number; errors: number; ms: number }>;
  counts: Record<string, number>;
  size: number;
  notices: {
    id: string;
    run: string;
    created: string;
    priority: string;
    agent: string;
    category: string;
    message: string;
    unread: boolean;
  }[];
  history: {
    id: string;
    created: string;
    kind: string;
    deliveries: number;
    attempts: number;
    status: string;
  }[];
  templates: Spec[];
  tools: Record<string, string>;
  events: string[];
};
export const root = "/workflows";
export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function timing(s: Schedule) {
  if (s.kind === "event") return s.event;
  if (s.kind === "manual") return "On demand";
  return (
    (s.kind === "daily"
      ? "Daily"
      : s.kind === "monthly"
        ? "Day " + s.month_day
        : s.days.map((i) => days[i]).join(", ")) +
    " · " +
    s.times.join(", ") +
    " · " +
    s.timezone
  );
}
export const freshNode = (i: number): NodeSpec => ({
  tool: "productivity.summary",
  prompt: "",
  after: i ? [i - 1] : [],
  timeout: 15,
  retries: 1,
});
export const blank: Spec = {
  name: "",
  description: "",
  alerts: true,
  parallel: 2,
  schedule: {
    kind: "manual",
    times: ["07:00"],
    days: [0],
    month_day: 1,
    event: "",
    timezone: "Asia/Kolkata",
  },
  steps: [freshNode(0)],
};
export const changed = () => document.dispatchEvent(new Event("nexus:workflows"));
