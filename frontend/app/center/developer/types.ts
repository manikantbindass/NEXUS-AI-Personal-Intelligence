export type Repo = {
  id: string;
  name: string;
  phase: string;
  blocker: string;
  monitored: boolean;
  synced: string | null;
  problem: string;
};
export type Home = { configured: boolean; login: string; repositories: Repo[] };
export type Choice = { id: number; name: string };
type Profile = {
  description: string;
  branch: string;
  activity: string;
  readme: string;
  languages: string[];
  paths: string[];
  architecture: string;
  stack: string[];
  roadmap: string[];
  gaps: string[];
  unfinished: string[];
  branches: string[];
  releases: string[];
  tags: string[];
  contributors: string[];
  unavailable: string[];
  created: string;
  commits: { title: string; sha: string; date: string }[];
  deployments: { name: string; state: string }[];
  alerts: { name: string; severity: string; affected: string; patched: string }[];
};
export type Detail = Repo & {
  snapshot: Profile[];
  milestone: { id_local: string; title: string; done: boolean }[];
  issue: {
    number: number;
    title: string;
    category: string;
    priority: string;
    duplicates: number[];
    paths: string[];
    solution: string;
  }[];
  pull: { number: number; title: string; head: string; draft: boolean }[];
  review: {
    number: number;
    sha: string;
    files: number;
    total: number;
    findings: {
      file: string;
      line: number | null;
      severity: string;
      evidence: string;
      reason: string;
    }[];
  }[];
  run: {
    id: number;
    name: string;
    branch: string;
    status: string;
    seconds: number | null;
    reason: string;
    repeated?: number;
  }[];
  alert: { id_local: string; message: string; unread: boolean; created: string }[];
  tasks: {
    id: string;
    goal: string;
    status: string;
    digest: string;
    expires: string;
    prompt: string;
    report: string;
    created: string;
  }[];
};
export type Act = (path: string, body?: object, method?: string) => Promise<boolean>;
export const root = "/github/repositories/";
export function date(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not synced";
}
