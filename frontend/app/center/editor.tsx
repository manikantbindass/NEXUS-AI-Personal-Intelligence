"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";
import { categories, sourceCategories, useCenter, type Edit } from "./data";

export const modes = ["Remote", "Hybrid", "On-site", "Unspecified"];
export const levels = ["Unspecified", "Fresher", "0–2 years", "2+ years"];
export const stages = [
  "Saved",
  "Shortlisted",
  "Ready to apply",
  "Applied",
  "Assessment pending",
  "Interview scheduled",
  "Interview completed",
  "Offer received",
  "Rejected",
  "Withdrawn",
  "Closed",
  "Interview",
  "Offer",
];
export const kinds = ["Article", "Document", "Personal notes", "AI analysis"];
export const sessions = ["Topic", "Study", "Revision", "Mock"];
const labels = {
  jobs: "opportunity",
  sources: "reference",
  projects: "project",
  tasks: "task",
  study: "study entry",
};
export default function Editor({ edit, close }: { edit: Edit; close: () => void }) {
  const { data, busy, run } = useCenter();
  const { section, item } = edit;
  const modal = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [type, setType] = useState(item && "kind" in item ? item.kind : sessions[0]);
  const values: Record<string, unknown> = { ...edit.defaults, ...item };
  const path = (section === "tasks" ? "/tasks" : "/dashboard/" + section) + (item ? "/" + item.id : "");
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function field(
    key: string,
    label: string,
    options: {
      type?: string;
      choices?: string[];
      optional?: boolean;
      max?: number;
      value?: string;
      hint?: string;
    } = {},
  ) {
    const { type = "text", choices, optional, max, value = "", hint } = options;
    const props = { name: key, defaultValue: String(values[key] ?? value), required: !optional };
    return (
      <label key={key} className={type === "textarea" || key === "title" ? "span-two" : ""}>
        {label}
        {choices ? (
          <select
            {...props}
            onChange={(e) => {
              if (key === "kind") setType(e.target.value);
            }}
          >
            {choices.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : type === "textarea" ? (
          <textarea {...props} maxLength={3000} rows={3} />
        ) : (
          <input
            {...props}
            type={type}
            placeholder={hint}
            maxLength={max ?? 180}
            min={type === "number" ? 0 : undefined}
            max={type === "number" ? max : undefined}
          />
        )}
      </label>
    );
  }
  function check(key: string, label: string, fallback = false) {
    return (
      <label className="toggle-field">
        <input type="checkbox" name={key} defaultChecked={Boolean(values[key] ?? fallback)} />
        {label}
      </label>
    );
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const body: Record<string, unknown> = Object.fromEntries(fields);
    for (const k of ["minutes", "questions", "correct", "progress"])
      if (k in body) body[k] = Number(body[k]);
    for (const k of ["published", "due_date"]) if (body[k] === "") body[k] = null;
    if (section === "study") {
      body.completed = fields.has("completed");
      if (
        Number(body.correct) > Number(body.questions) ||
        (type === "Mock" && body.completed && !body.questions)
      )
        return setError("Check correct answers and total questions.");
      if (body.completed && String(body.day) > data.today)
        return setError("A future study entry cannot be completed.");
    }
    if (section === "sources") body.saved = fields.has("saved");
    if (!String(body.title).trim()) return setError("Enter a title.");
    if (await run(path, item ? (section === "tasks" ? "PATCH" : "PUT") : "POST", body)) close();
    else setError("Unable to save. Check the form, including links and duplicate job URLs.");
  }
  return (
    <dialog
      className="editor"
      ref={modal}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="editor-title">
            {item ? "Edit" : "Add"} {labels[section]}
          </h2>
          <button type="button" aria-label="Close editor" onClick={close}>
            <X />
          </button>
        </div>
        <div className="edit-grid">
          {field(
            "title",
            section === "study" ? "Topic or session name" : section === "jobs" ? "Job title" : "Title",
          )}
          {section === "tasks" && (
            <>
              {field("category", "Category", { choices: categories })}
              {field("due_date", "Deadline", { type: "date", optional: true })}
            </>
          )}
          {section === "jobs" && (
            <>
              {field("company", "Company", { max: 80 })}
              {field("location", "Location", { max: 80 })}
              {field("mode", "Work mode", { choices: modes })}
              {field("experience", "Experience", { choices: levels })}
              {field("url", "Original job URL", { type: "url", max: 2048 })}
              {field("status", "Application status", { choices: stages })}
              {field("skills", "Required skills", { optional: true, max: 500, hint: "Comma-separated" })}
              {field("description", "Job description", { type: "textarea", optional: true })}
              {field("notes", "Interview preparation notes", { type: "textarea", optional: true })}
            </>
          )}
          {section === "sources" && (
            <>
              {field("kind", "Type", { choices: kinds })}
              {field("category", "Category", { choices: sourceCategories })}
              {field("source", "Source or filename")}
              {field("published", "Publication date", { optional: true, type: "date" })}
              {field("url", "Source URL", { type: "url", optional: true, max: 2048 })}
              {field("tags", "Tags", { optional: true, max: 500, hint: "Comma-separated" })}
              {field("notes", "Notes", { type: "textarea", optional: true })}
              {check("saved", "Save to reading list", true)}
            </>
          )}
          {section === "projects" && (
            <>
              {field("url", "Repository URL", { type: "url", optional: true, max: 2048 })}
              {field("documentation", "Documentation URL", { type: "url", optional: true, max: 2048 })}
              {field("stack", "Technology stack", { optional: true, max: 500 })}
              {field("progress", "Completion (%)", { type: "number", max: 100, value: "0" })}
            </>
          )}
          {section === "study" && (
            <>
              {field("subject", "Subject", { max: 80 })}
              {field("kind", "Entry type", { choices: sessions })}
              {field("day", "Date", { type: "date", value: data.today })}
              {field("minutes", "Minutes", { type: "number", value: "0", max: 1440 })}
              {field("questions", "Questions attempted", { type: "number", value: "0", max: 10000 })}
              {field("correct", "Correct answers", { type: "number", value: "0", max: 10000 })}
              {check("completed", "Completed")}
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="row mt-6">
          {item && (
            <button
              className="danger"
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!confirm) return setConfirm(true);
                if (await run(path, "DELETE")) close();
                else setError("Unable to remove this record.");
              }}
            >
              <Trash2 size={15} />
              {confirm ? "Confirm deletion" : "Delete"}
            </button>
          )}
          <button type="submit" disabled={busy} className="primary ml-auto">
            {busy ? "Saving…" : "Save " + labels[section]}
          </button>
        </div>
      </form>
    </dialog>
  );
}
