export type Point = {
  name: string;
  country: string;
  unit: string;
  value: string;
  frequency: string;
  period: string;
  status: string;
  release: string;
  url: string;
  revision: string;
  published: string | null;
};
export type Release = {
  id: string;
  identity: string;
  title: string;
  institution: string;
  category: string;
  source_class: string;
  analysis: string;
  topic: string;
  url: string;
  published: string | null;
  retrieved: string;
  provider: string;
  origin: string;
  summary: string;
  reference: string;
  identifier: string;
  section: string;
  department: string;
  revision: string;
  event: string | null;
  effective: string | null;
  deadline: string | null;
  provisions: string;
  affected: string;
  rationale: string;
  tags: string;
  points: Point[];
  changes: string[];
  version: number;
  current: boolean;
};
export type Series = {
  points: Point[];
  name: string;
  country: string;
  unit: string;
  frequency: string;
  institution: string;
  origin: string;
  kind: string;
  delta: string | null;
  basis: string;
};
export type Exercise = {
  id: string;
  release_id: string;
  mode: string;
  prompt: string;
  options: string[];
  finished: string | null;
  answer?: string;
  solution?: string;
  outcome?: string;
  feedback?: Record<string, string>;
  response?: string;
};
export type Snapshot = {
  items: Release[];
  series: Series[];
  today: string;
  timezone: string;
  reviewed: string;
  topics: string[];
  units: Record<string, string>;
  guide: Record<string, string[]>;
  next_run: string | null;
  syllabus: { year: number | null; source: string; section: string; papers: string[] };
  alerts: { id: string; reason: string; title: string; origin: string }[];
  mail: { subject: string; sender: string }[];
  prefs: {
    year: number | null;
    feeds: Record<string, number>;
    reports: string[];
    at: string;
    alerts: string[];
    lead: number;
  };
  feeds: { key: string; name: string; method: string; category: string; url: string }[];
  directory: Record<string, Record<string, string>>;
  checks: Record<
    string,
    { status: string; success: string | null; attempt: string; added?: number; updated?: number }
  >;
  exercises: Exercise[];
  reports: { id: string; title: string; body: string }[];
};
export type Props = { s: Snapshot };
export const periods = ["daily", "weekly", "monthly"];
export const modes = ["MCQ", "MSQ", "Descriptive", "Essay", "Precis", "Case study", "Interview"];
export const form = (f: HTMLFormElement) =>
  Object.fromEntries(new FormData(f)) as Record<string, string>;
