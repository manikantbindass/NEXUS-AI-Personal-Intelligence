export type DocumentRow = {
  id: string;
  title: string;
  version: number;
  kind: string;
  status: string;
  collection: string | null;
  created: string;
  indexed_at: string | null;
  chunks: number;
  size: number;
  problem: string;
  pages: number;
};
export type Catalog = {
  documents: DocumentRow[];
  counts: Record<string, number>;
  total: number;
  bytes: number;
  matching: number;
  collections: { name: string; id: string }[];
  kinds: string[];
  usage: { searches: number; tokens: number; ms: number } | null;
};
export type Citation = {
  document: string;
  chunk: string;
  title: string;
  page: number | null;
  section: string;
  excerpt: string;
  score: number;
  version: number;
};
export type Result = {
  answer: string;
  citations: Citation[];
  model: string;
  engine: string;
  latency_ms: number;
  token_estimate: number;
};
export type Detail = {
  document: DocumentRow;
  offset: number;
  passages: { id: string; section: string; page: number | null; body: string; ordinal: number }[];
  versions: {
    title: string;
    status: string;
    version: number;
    model: string;
    digest: string;
    created: string;
    attempts: number;
    metrics: { embedded: number; reused: number; ocr_pages: number; token_estimate: number };
  }[];
};
export const root = "/knowledge";
export const bytes = (n: number) =>
  n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KiB" : (n / 1048576).toFixed(2) + " MiB";
export const label = (p: { page: number | null; section: string }) =>
  [p.page ? "Page " + p.page : "", p.section].filter(Boolean).join(" · ");
export const when = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
