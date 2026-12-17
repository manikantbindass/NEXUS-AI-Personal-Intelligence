"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ArrowUpRight,
  Plus,
  Upload,
  LockKeyhole,
  FileText,
  FolderOpen,
  Search,
  SlidersHorizontal,
  Pencil,
  Library,
  BookOpenText,
  Layers3,
  Database,
  Clock3,
} from "lucide-react";
import { request, uploadKnowledge } from "../../api";
import { useCenter } from "../data";
import { Panel, Empty, Status } from "../ui";
import { Reader } from "./reader";
import { root, bytes, label, when, type Catalog, type Detail, type Result } from "./types";

export default function Knowledge() {
  const { search } = useCenter();
  const [data, set] = useState<Catalog>(),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const [collection, choose] = useState(""),
    [offset, jump] = useState(0),
    [kind, type] = useState(""),
    [status, filter] = useState(""),
    [name, find] = useState(""),
    [refresh, bump] = useState(0);
  const [result, answer] = useState<Result>(),
    [reader, open] = useState<Detail>(),
    [highlight, mark] = useState(""),
    [deleting, confirm] = useState(""),
    [group, edit] = useState<"new" | "rename">(),
    [replacing, replace] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [picked, pick] = useState<string[]>([]);
  const pending = (data?.counts.UPLOADED || 0) + (data?.counts.PROCESSING || 0);
  const selected = data?.collections.find((c) => c.id === collection);
  function reset() {
    pick([]);
    jump(0);
    answer(undefined);
    edit(undefined);
    confirm("");
    say("");
  }
  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ q: name || search, kind, status, offset: String(offset) });
    if (collection) params.set("collection", collection);
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const d = await request<Catalog>(root + "?" + params);
        if (!live) return;
        set(d);
        if (d.counts.UPLOADED || d.counts.PROCESSING) timer = setTimeout(load, 2000);
      } catch (e) {
        if (live) fail((e as Error).message);
      }
    }
    const start = setTimeout(load, 100);
    return () => {
      live = false;
      clearTimeout(start);
      clearTimeout(timer);
    };
  }, [name, search, collection, status, kind, offset, refresh]);
  async function perform(work: () => Promise<void>, reload = true) {
    wait(true);
    fail("");
    say("");
    try {
      await work();
      if (reload) {
        pick([]);
        answer(undefined);
        bump((x) => x + 1);
      }
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function inspect(id: string, chunk = "", quote = "", start = 0) {
    await perform(async () => {
      const p = new URLSearchParams({ limit: "5", offset: String(start) });
      if (chunk) p.set("chunk", chunk);
      const d = await request<Detail>(root + "/documents/" + id + "?" + p);
      mark(quote);
      open(d);
    }, false);
  }
  const inspectFromChat = useEffectEvent((id: string, chunk: string) => {
    void inspect(id, chunk);
  });
  useEffect(() => {
    const target = sessionStorage.getItem("knowledge-source");
    if (!target) return;
    const timer = setTimeout(() => {
      sessionStorage.removeItem("knowledge-source");
      const [id, chunk] = target.split("/");
      if (/^[a-f0-9-]{36}$/.test(id) && /^[a-f0-9-]{36}$/.test(chunk)) inspectFromChat(id, chunk);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="career career-stack ki">
      <div className="title-line">
        <div>
          <h1>Knowledge Intelligence</h1>
          <p>Search your private documents and check every answer against its source.</p>
        </div>
        <input
          hidden
          ref={input}
          type="file"
          aria-label="Choose knowledge file"
          accept=".pdf,.docx,.xlsx,.pptx,.csv,.txt,.md,.html,.jpg,.jpeg,.png"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            void perform(async () => {
              const params = new URLSearchParams();
              if (replacing) params.set("replace", replacing);
              else if (collection) params.set("collection", collection);
              await uploadKnowledge(file, params);
              reset();
              find("");
              type("");
              filter("");
              say(file.name + " queued for indexing.");
            });
          }}
        />
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            replace("");
            input.current?.click();
          }}
        >
          <Upload /> Upload document
        </button>
      </div>
      {error && (
        <div className="filters" role="alert">
          {error}
          <button
            className="outline"
            onClick={() => {
              fail("");
              bump((n) => n + 1);
            }}
          >
            Refresh
          </button>
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {!data && !error && <p>Loading your library…</p>}
      {data && (
        <>
          <section className="ki-hero">
            <div className="ki-eyebrow">
              <LockKeyhole size={13} /> Private library
            </div>
            <h2>Ask your documents</h2>
            <form
              className="career-stack"
              onChange={() => answer(undefined)}
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const values = Object.fromEntries(form);
                answer(undefined);
                void perform(
                  async () =>
                    answer(
                      await request<Result>(root + "/ask", "POST", {
                        question: values.question,
                        documents: picked,
                        rerank: form.has("rerank"),
                        collection: collection || null,
                        kind: kind || null,
                        top_k: Number(values.limit),
                        page: Number(values.page) || null,
                        section: values.section || null,
                        since: values.since || null,
                        until: values.until || null,
                      }),
                    ),
                  false,
                );
              }}
            >
              {picked.length > 0 && (
                <div className="filters">
                  <b>
                    Searching {picked.length} selected {picked.length === 1 ? "file" : "files"}
                  </b>
                  <button
                    type="button"
                    className="more"
                    onClick={() => {
                      pick([]);
                      answer(undefined);
                    }}
                  >
                    Clear selection
                  </button>
                </div>
              )}
              <div className="ki-ask">
                <Search size={20} />
                <input
                  aria-label="Ask a question"
                  name="question"
                  maxLength={1500}
                  required
                  placeholder="What did I learn about…"
                  onChange={() => answer(undefined)}
                />
                <button className="primary" disabled={busy || !data.counts.INDEXED}>
                  Ask <ArrowUpRight />
                </button>
              </div>
              <div className="filters">
                <select
                  aria-label="Knowledge collection"
                  value={collection}
                  onChange={(e) => {
                    choose(e.target.value);
                    reset();
                  }}
                >
                  <option value="">All collections</option>
                  {data.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="File format"
                  value={kind}
                  onChange={(e) => {
                    type(e.target.value);
                    reset();
                  }}
                >
                  <option value="">All formats</option>
                  {data.kinds.map((k) => (
                    <option value={k} key={k}>
                      {k.toUpperCase()}
                    </option>
                  ))}
                </select>
                <button
                  className="outline"
                  type="button"
                  onClick={() => edit(group ? undefined : "new")}
                >
                  <Plus /> Collection
                </button>
                {selected && (
                  <button type="button" className="outline" onClick={() => edit("rename")}>
                    <Pencil /> Rename
                  </button>
                )}
              </div>
              <details>
                <summary>
                  <SlidersHorizontal size={14} /> Evidence filters
                </summary>
                <div className="career-grid">
                  <label>
                    Uploaded from
                    <input name="since" type="date" />
                  </label>
                  <label>
                    Through
                    <input name="until" type="date" />
                  </label>
                  <label>
                    PDF page
                    <input name="page" type="number" min="1" />
                  </label>
                  <label>
                    Section
                    <input name="section" maxLength={80} />
                  </label>
                  <label>
                    Maximum passages
                    <input name="limit" type="number" defaultValue={5} required min={1} max={10} />
                  </label>
                  <label className="toggle-field">
                    <input type="checkbox" name="rerank" defaultChecked />
                    Prioritize matching phrases
                  </label>
                </div>
              </details>
            </form>
            {group && (
              <form
                className="filters"
                key={group}
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = new FormData(e.currentTarget).get("name");
                  void perform(async () => {
                    const c = await request<{ id: string }>(
                      root + "/collections" + (group === "new" ? "" : "/" + collection),
                      group === "new" ? "POST" : "PATCH",
                      { name: n },
                    );
                    choose(c.id);
                    reset();
                  });
                }}
              >
                <input
                  aria-label="Collection name"
                  placeholder="Collection name"
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={group === "rename" ? selected?.name : ""}
                />
                <button className="primary" disabled={busy}>
                  Save collection
                </button>
                <button type="button" className="outline" onClick={() => edit(undefined)}>
                  Cancel
                </button>
              </form>
            )}
          </section>
          {result && (
            <Panel
              title="Evidence from your library"
              icon={BookOpenText}
              action={
                <button className="more" onClick={() => answer(undefined)}>
                  Clear
                </button>
              }
            >
              <div className="career-stack">
                {!result.citations.length ? (
                  <Empty>{result.answer}</Empty>
                ) : (
                  <>
                    {result.answer.startsWith("Only one") && (
                      <p>Only one document matched. A comparison needs more evidence.</p>
                    )}
                    {result.citations.map((c, i) => (
                      <article key={c.chunk} className="ki-hit">
                        <div>
                          <b>
                            [{i + 1}] {c.title}
                          </b>
                          <p>
                            v{c.version} {label(c) && " · " + label(c)}
                          </p>
                          <blockquote>{c.excerpt}</blockquote>
                        </div>
                        <button
                          className="outline"
                          onClick={() => inspect(c.document, c.chunk, c.excerpt)}
                        >
                          View source <ArrowUpRight />
                        </button>
                      </article>
                    ))}
                  </>
                )}
                <small>
                  Extracted passages · {result.latency_ms} ms · {result.engine} · {result.model} · No
                  external API charges
                </small>
              </div>
            </Panel>
          )}
          <div className="ki-metrics">
            {(
              [
                [Library, "Documents", data.total],
                [BookOpenText, "Indexed", data.counts.INDEXED || 0],
                [Clock3, "Processing", pending],
                [FileText, "Failed", data.counts.FAILED || 0],
                [Layers3, "Collections", data.collections.length],
                [Database, "Source size", bytes(data.bytes)],
              ] as const
            ).map(([Icon, text, value]) => (
              <div key={text}>
                <small>
                  <Icon size={15} />
                  {text}
                </small>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <Panel
            title="Recent uploads"
            icon={FolderOpen}
            action={
              <Status>
                {data.matching} {data.matching === 1 ? "file" : "files"}
              </Status>
            }
          >
            <div className="career-stack">
              <div className="filters">
                <input
                  aria-label="Find document"
                  placeholder="Filter by filename"
                  value={name}
                  onChange={(e) => {
                    find(e.target.value);
                    jump(0);
                  }}
                />
                <select
                  value={status}
                  aria-label="Index status"
                  onChange={(e) => {
                    filter(e.target.value);
                    jump(0);
                  }}
                >
                  <option value="">All statuses</option>
                  {["INDEXED", "UPLOADED", "PROCESSING", "FAILED"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              {!data.documents.length && (
                <Empty>
                  {data.total
                    ? "No documents match these filters."
                    : "Upload a file to start. Only indexed documents appear in answers."}
                </Empty>
              )}
              {data.documents.map((d) => (
                <div key={d.id} className="ki-file">
                  <div className="ki-line">
                    {d.status === "INDEXED" && (
                      <input
                        aria-label={"Search within " + d.title}
                        type="checkbox"
                        disabled={busy || (!picked.includes(d.id) && picked.length >= 10)}
                        checked={picked.includes(d.id)}
                        onChange={(e) => {
                          pick(e.target.checked ? [...picked, d.id] : picked.filter((k) => k !== d.id));
                          answer(undefined);
                        }}
                      />
                    )}
                    <span className="ki-icon">{d.kind.toUpperCase()}</span>
                    <div className="ki-grow">
                      <button className="ki-link" onClick={() => inspect(d.id)}>
                        {d.title}
                      </button>
                      <p>
                        v{d.version} · {when(d.created)} · {bytes(d.size)} · {d.chunks} passages
                      </p>
                    </div>
                    <span className="ki-state" data-state={d.status}>
                      {d.status}
                    </span>
                    <button className="outline" onClick={() => inspect(d.id)}>
                      Preview
                    </button>
                  </div>
                  {d.problem && <p role="alert">{d.problem}</p>}
                  <details>
                    <summary>Manage {d.title}</summary>
                    <div className="filters">
                      <select
                        disabled={busy}
                        aria-label={"Move " + d.title}
                        value={d.collection || ""}
                        onChange={(e) => {
                          const id = e.target.value;
                          void perform(async () => {
                            await request(root + "/documents/" + d.id, "PATCH", {
                              collection: id || null,
                            });
                          });
                        }}
                      >
                        <option value="">Unfiled</option>
                        {data.collections.map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      {!["PROCESSING", "UPLOADED"].includes(d.status) && (
                        <>
                          <button
                            className="outline"
                            disabled={busy}
                            onClick={() =>
                              perform(async () => {
                                await request(root + "/documents/" + d.id + "/reindex", "POST", {});
                              })
                            }
                          >
                            {d.status === "FAILED" ? "Retry indexing" : "Re-index"}
                          </button>
                          <button
                            className="outline"
                            disabled={busy}
                            onClick={() => {
                              replace(d.id);
                              input.current?.click();
                            }}
                          >
                            Replace file
                          </button>
                        </>
                      )}
                      <button className="outline" onClick={() => confirm(d.id)}>
                        Delete
                      </button>
                    </div>
                    {deleting === d.id && (
                      <div className="filters">
                        <p>Delete this file, version history and all indexed passages?</p>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() =>
                            perform(async () => {
                              await request(root + "/documents/" + d.id, "DELETE");
                              reset();
                            })
                          }
                        >
                          Confirm deletion
                        </button>
                        <button className="outline" onClick={() => confirm("")}>
                          Cancel
                        </button>
                      </div>
                    )}
                    <p>
                      Replacing retires the previous content immediately. Only version metadata is kept.
                    </p>
                  </details>
                </div>
              ))}
              {(offset > 0 || data.matching > 15) && (
                <div className="filters">
                  <button className="outline" disabled={!offset} onClick={() => jump(offset - 15)}>
                    Previous
                  </button>
                  <button
                    className="outline"
                    disabled={offset + 15 >= data.matching}
                    onClick={() => jump(offset + 15)}
                  >
                    Next
                  </button>
                </div>
              )}
              <small>
                Up to 5 MiB per file · PDF, DOCX, PPTX, XLSX, CSV, TXT, Markdown, HTML, PNG or JPEG.
                Scans require English OCR data. Uploads use the selected collection.
              </small>
            </div>
          </Panel>
        </>
      )}
      {reader && (
        <Reader
          detail={reader}
          close={() => open(undefined)}
          turn={(n) => inspect(reader.document.id, "", "", n)}
          highlight={highlight}
        />
      )}
    </div>
  );
}
