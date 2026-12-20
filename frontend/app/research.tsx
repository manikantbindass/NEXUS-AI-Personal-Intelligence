"use client";

import { useState, type FormEvent } from "react";
import { API } from "./api";
import { BookOpen, FileText, FileUp, ListFilter, LoaderCircle, Search, X } from "lucide-react";

type Results = {
  filename: string;
  pages: number;
  term_count: number;
  citations: { page: number; excerpt: string; matched_terms: string[] }[];
};

export default function Research({limit=5,onActivity}:{limit?:number;onActivity?:(running:boolean)=>void}) {
  const [file, setFile] = useState<File | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);

  function choose(next: File | null) {
    if (busy) return;
    setResults(undefined);
    setError("");
    setFile(null);
    if (next && !next.name.toLowerCase().endsWith(".pdf")) {
      setError("Choose a PDF file.");
    } else if (next && next.size > 5 * 1024 * 1024) {
      setError("Choose a PDF up to 5 MiB.");
    } else {
      setFile(next);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file || !query.trim() || busy) return;
    setBusy(true);
    onActivity?.(true);
    setResults(undefined);
    setError("");
    try {
      const response = await fetch(API + "/research/search", {
        credentials: "include",
        method: "POST",
        headers: {
          "X-Nexus-Request": "1",
          "Content-Type": "application/pdf",
          "X-Filename": encodeURIComponent(file.name),
          "X-Query": encodeURIComponent(query.trim()),
        },
        body: file,
        signal: AbortSignal.timeout(30000),
      });
      if (response.status === 401) { window.location.replace("/login"); return; }
      const data = await response.json();
      if (response.ok) setResults(data);
      else setError(typeof data.detail === "string" ? data.detail : "Check your document and search terms.");
    } catch {
      setError("Search unavailable. Check that the local API is running on port 8015 and try again.");
    } finally {
      setBusy(false);
      onActivity?.(false);
    }
  }

  return <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
    <form onSubmit={submit} className="panel p-6 sm:p-8">
      <h2><FileText/> Source document</h2>
      {file ? <div className="drop">
        <FileText size={28}/>
        <strong className="break-all">{file.name}</strong>
        <button className="inline-flex items-center gap-1 text-sm underline" type="button" disabled={busy} onClick={() => choose(null)}><X size={14}/>Remove</button>
      </div> :
        <label className={`drop cursor-pointer ${drag ? "active" : ""}`}
          onDragOver={e => {e.preventDefault(); setDrag(true);}}
          onDragLeave={() => setDrag(false)}
          onDrop={e => {e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0] ?? null);}}>
          <FileUp size={29} strokeWidth={1.6}/>
          <span>Drop a PDF or <span className="underline underline-offset-4">browse</span></span>
          <span className="muted text-xs">Selectable text · 5 MiB · 100 pages max</span>
          <input type="file" accept=".pdf,application/pdf" aria-label="Choose PDF" className="sr-only"
            onChange={e => choose(e.target.files?.[0] ?? null)}/>
        </label>}
      <label htmlFor="terms" className="text-sm font-medium">Search terms</label>
      <input id="terms" maxLength={200} value={query} placeholder="e.g. monetary policy"
        disabled={busy} autoComplete="off" onChange={e => {setQuery(e.target.value); setResults(undefined); setError("");}}/>
      {error && <p role="alert" className="mt-3 text-sm error">{error}</p>}
      <button className="submit" disabled={!file || !query.trim() || busy}>
        {busy ? <LoaderCircle className="animate-spin" size={18}/> : <Search size={18}/>}
        {busy ? "Searching…" : "Search document"}
      </button>
    </form>
    <section className="panel flex flex-col" aria-live="polite">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 p-6 sm:px-8">
        <h2><BookOpen/> Passages</h2>
        {results && <span className="text-sm muted">{results.pages} {results.pages === 1 ? "page" : "pages"} searched</span>}
      </div>
      {results?.citations.length ? <div className="px-6 sm:px-8">
        <p className="pt-5 text-sm muted break-all">{results.filename}</p>
        {results.citations.slice(0,limit).map(hit => <article key={hit.page} className="py-6 border-b border-white/10 last:border-none">
          <div className="flex items-center justify-between gap-3">
            <h3 className="eyebrow">Page {hit.page}</h3>
            <span className="text-xs muted">{hit.matched_terms.length} of {results.term_count} terms matched</span>
          </div>
          <blockquote className="my-3 leading-7 wrap-anywhere">{hit.excerpt}</blockquote>
          <div className="flex flex-wrap gap-2">{hit.matched_terms.map(term => <span className="term" key={term}>{term}</span>)}</div>
        </article>)}
      </div> : <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="symbol"><ListFilter size={29} strokeWidth={1.6}/></div>
        <h3 className="mt-3 text-xl tracking-tight">{busy ? "Reading document…" : results ? "No matching passages" : "Find the source"}</h3>
        <p className="max-w-80 text-sm leading-6 muted">{busy ? "Checking each page for your terms." : results ? "Try a different spelling or fewer keywords." : `Search to see up to ${limit} ${limit===1?"excerpt":"excerpts"}, ranked by matching terms, with page numbers for verification.`}</p>
      </div>}
    </section>
  </div>;
}
