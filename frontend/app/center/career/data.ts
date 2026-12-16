import { useEffect, useState } from "react";
import { request } from "../../api";
import { useCenter } from "../data";

type Board = { provider: string; slug: string; company: string };
export type Settings = {
  roles: string;
  levels: string;
  types: string;
  interests: string;
  locations: string;
  boards: Board[];
  scheduled: boolean;
  daily: boolean;
  weekly: boolean;
  timezone: string;
  at: string;
};
export type Counts = Record<string, number>;
type Tracking = {
  stage: string;
  recruiter?: string;
  interview?: string;
  applied?: string;
  follow_up?: string;
  deadline?: string;
  resume?: string;
  notes: string;
};
type Score = {
  closed: boolean;
  fresh: boolean;
  points: Counts;
  unknown: string[];
  matched: string[];
  mentions: string[];
  missing: string[];
  optional: string[];
  growth: string[];
  risks: string[];
  rank: number;
  reasons: Counts;
  band: string;
  score: number;
  tip: string;
  deadline?: string;
  years: number | null;
  education: string;
  employment: string;
};
export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  mode: string;
  skills: string;
  experience: string;
  source: string;
  url: string;
  first: string;
  published: string | null;
  retrieved: string | null;
  salary: string;
  tracking: Tracking;
  match: Score;
};
export type Summary = {
  today: string;
  settings: Settings;
  current: string | null;
  jobs: Job[];
  weights: Counts;
  versions: { id: string; created: string; reviewed: boolean; name: string }[];
  analytics: {
    active: number;
    new: number;
    fresh: number;
    upcoming: string[];
    due: string[];
    deadlines: string[];
    bands: Counts;
    stages: Counts;
    monthly: Counts;
    gaps: Counts;
    interviews: number;
    applications: number;
  };
  monitor: {
    attempted?: string;
    results?: Record<string, Counts & { error?: string }>;
    retry?: string[];
    evaluated?: number;
  };
  next_run: string | null;
  reports: {
    date: string;
    period: string;
    since: string;
    previous?: number;
    coverage?: { board: string; error: string | null }[];
    new: number;
    total: number;
    companies: Counts;
    skills: Counts;
    learn: Counts;
    progress: Counts;
    mail_count: number;
    mail_categories?: Counts;
    jobs: {
      title: string;
      company: string;
      first: string;
      published: string;
      score: number;
      stage: string;
      best: boolean;
      deadline: string;
      interview: string;
      follow_up: string;
      url: string;
    }[];
  }[];
};
export type Version = {
  id: string;
  filename: string;
  reviewed: boolean;
  profile: Record<string, string | number | null>;
  gaps: string[];
  lines: Counts;
  text: string;
  mentions: string[];
};
type Question = {
  key: string;
  question: string;
  why: string;
  evaluates: string;
  framework: string;
  example: string;
  follow: string;
  resource: string;
};
export type Detail = {
  id: string;
  description: string;
  board?: string;
  mail: {
    subject: string;
    sender: string;
    category: string;
    match: string;
    suggestion: string;
    address: string;
  }[];
  history: { kind: string; at: string; detail: Record<string, string | string[]> }[];
  kit: {
    summary: string;
    resume: string;
    advice: string[];
    checklist: string[];
    cover: string;
    body: string;
    subject: string;
    research: Record<string, string>;
    references: {
      url: string;
      source: string;
      date: string;
      title: string;
      notes: string;
      kind: string;
    }[];
    questions: Question[];
    study: string[];
  };
};

export function useCareer<T>(
  path = "",
  revision = 0,
): {
  result?: T;
  error?: string;
  path?: string;
} {
  const { data } = useCenter();
  const [snapshot, set] = useState<{ path: string; result?: T; error?: string }>();
  useEffect(() => {
    let active = true;
    request<T>("/career" + path)
      .then((result) => {
        if (active) set({ path, result });
      })
      .catch((e) => {
        if (active) set({ path, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [path, data, revision]);
  return snapshot?.path === path ? snapshot : {};
}
export const list = (items: string[]) => items.join(", ") || "—";
export function pairs(counts: Counts) {
  return (
    Object.entries(counts)
      .map(([k, v]) => k + " · " + Number(v.toFixed(2)))
      .join("   /   ") || "No observations"
  );
}
export const fields = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>;
