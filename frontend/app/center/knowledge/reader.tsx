import { useEffect, useRef } from "react";
import { X, ArrowLeft, ArrowRight } from "lucide-react";
import { label, when, bytes, type Detail } from "./types";
export function Reader({
  detail,
  close,
  turn,
  highlight,
}: {
  detail: Detail;
  close: () => void;
  turn: (page: number) => void;
  highlight: string;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = modal.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => {
    if (modal.current) modal.current.scrollTop = 0;
  }, [detail]);
  const row = detail.document;
  return (
    <dialog className="ki-dialog" aria-label="Document preview" ref={modal} onCancel={close}>
      <div className="career-stack">
        <div className="ki-heading">
          <div>
            <small>DOCUMENT PREVIEW · V{row.version}</small>
            <h2>{row.title}</h2>
          </div>
          <button className="outline" onClick={close} aria-label="Close preview">
            <X size={16} />
          </button>
        </div>
        <p>
          {row.status} · {bytes(row.size)} · {row.chunks} passages{" "}
          {row.indexed_at && " · Indexed " + when(row.indexed_at)}
        </p>
        {row.problem && <p role="alert">{row.problem}</p>}
        <details>
          <summary>Version history and indexing details</summary>
          {detail.versions.map((v) => (
            <div className="ki-block" key={v.version}>
              <b>
                v{v.version} · {v.title}
              </b>
              <p>
                {when(v.created)} · {v.status} · {v.attempts} indexing attempts
              </p>
              {v.model && (
                <p>
                  {v.model} · {v.metrics.embedded} new vectors · {v.metrics.reused} reused ·{" "}
                  {v.metrics.ocr_pages} OCR pages · ~{v.metrics.token_estimate} tokens · $0 API cost
                </p>
              )}
              <small>SHA-256 · {v.digest}</small>
            </div>
          ))}
        </details>
        {detail.passages.map((p) => (
          <article key={p.id} className="ki-block">
            <small>{label(p) || "Passage " + (p.ordinal + 1)}</small>
            <div className="ki-text">
              {highlight && p.body.includes(highlight) ? (
                <>
                  {p.body.slice(0, p.body.indexOf(highlight))}
                  <mark>{highlight}</mark>
                  {p.body.slice(p.body.indexOf(highlight) + highlight.length)}
                </>
              ) : (
                p.body
              )}
            </div>
          </article>
        ))}
        {row.chunks > 0 && (
          <div className="filters">
            <button
              className="outline"
              disabled={!detail.offset}
              onClick={() => turn(Math.max(0, detail.offset - 5))}
            >
              <ArrowLeft /> Previous
            </button>
            <span>
              {detail.offset + 1}–{detail.offset + detail.passages.length} of {row.chunks}
            </span>
            <button
              className="outline"
              disabled={detail.offset + detail.passages.length >= row.chunks}
              onClick={() => turn(detail.offset + 5)}
            >
              Next <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
