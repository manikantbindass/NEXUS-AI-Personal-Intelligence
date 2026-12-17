"use client";

import { GateStudio } from "./gate";
import Intelligence from "./career";
import { Mailbox } from "./mail";

import { useState } from "react";
import {
  BookMarked,
  BriefcaseBusiness,
  Clock3,
  CodeXml,
  GraduationCap,
  Landmark,
  ListChecks,
  Pencil,
  Star,
} from "lucide-react";
import { TaskRow } from "../tasks";
import {
  matches,
  minutes,
  pretty,
  rbi,
  sourceCategories,
  topics,
  useCenter,
  type Entry,
  type Source,
} from "./data";
import { kinds, levels, modes, sessions, stages } from "./editor";
import { StudyTrend } from "./overview";
import { Bar, Empty, Filter, LinkOut, More, Offline, Panel, Search, Status, Title } from "./ui";

function words(s: string) {
  return Array.from(
    new Set(
      s
        .toLowerCase()
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
}

export function Career() {
  const { data, edit, search } = useCenter();
  const [mode, setMode] = useState(""),
    [level, setLevel] = useState(""),
    [stage, setStage] = useState(""),
    [location, setLocation] = useState("");
  const found = data.jobs.filter(
    (j) =>
      matches(search, j.title, j.company, j.description, j.skills, j.location) &&
      (!mode || mode === j.mode) &&
      (!level || level === j.experience) &&
      (!stage || stage === j.status) &&
      (!location || location === j.location),
  );
  const skills = words(data.preferences.skills);
  return (
    <div className="stack">
      <Title
        name="Career Intelligence"
        description="Save sourced roles and track your applications."
        add={{ section: "jobs" }}
        label="Save opportunity"
      />
      <Intelligence>
        {data.google.connected && <Mailbox career />}
        <Panel
          title="Tracked opportunities"
          icon={BriefcaseBusiness}
          action={<Status>{found.length} roles</Status>}
        >
          <div className="filters">
            <Search placeholder="Search jobs or skills" />
            <Filter
              name="All locations"
              value={location}
              options={[...new Set(data.jobs.map((j) => j.location))]}
              change={setLocation}
            />
            <Filter name="Work mode" value={mode} options={modes} change={setMode} />
            <Filter name="Experience" value={level} options={levels} change={setLevel} />
            <Filter name="All statuses" value={stage} options={stages} change={setStage} />
          </div>
          {!found.length && (
            <Empty icon={BriefcaseBusiness}>
              {data.jobs.length
                ? "No matching opportunities."
                : "Save a job with its original URL to begin tracking it."}
            </Empty>
          )}
          {found.map((j) => {
            const required = words(j.skills);
            const missing = required.filter((s) => !skills.includes(s));
            return (
              <details key={j.id}>
                <summary>
                  {j.title} · {j.company} <Status>{j.status}</Status>
                  <small>{[j.location, j.mode, j.experience].join(" · ")}</small>
                </summary>
                <div className="detail">
                  <p>{j.description || "No description saved."}</p>
                  <h3>Skills</h3>
                  <p>{j.skills || "No requirements listed."}</p>
                  {skills.length > 0 && required.length > 0 ? (
                    <p>
                      {required.length - missing.length} of {required.length} listed skills match your
                      settings. {missing.length ? "Unmatched skills · " + missing.join(", ") : ""}
                    </p>
                  ) : (
                    <More tab="settings" text="Set your skills" />
                  )}
                  <h3>Interview preparation</h3>
                  <p>{j.notes || "Use Edit to add practice questions and preparation notes."}</p>
                  <div className="row">
                    <LinkOut url={j.url}>Original listing</LinkOut>
                    <button className="outline" onClick={() => edit({ section: "jobs", item: j })}>
                      <Pencil />
                      Edit application
                    </button>
                  </div>
                </div>
              </details>
            );
          })}
          <p className="muted text-xs mt-4">
            This quick comparison uses Settings skills. Open Matching for the reviewed resume breakdown.
          </p>
        </Panel>
      </Intelligence>
    </div>
  );
}

function score(items: Entry[]) {
  const attempts = items.reduce((n, x) => n + x.questions, 0);
  return attempts ? Math.round((100 * items.reduce((n, x) => n + x.correct, 0)) / attempts) : null;
}
export function Gate() {
  const { data, edit, search } = useCenter();
  const [filter, setFilter] = useState("");
  const done = data.study.filter((s) => s.completed);
  const subjects = [...new Set(data.study.map((s) => s.subject))];
  const total = minutes(data, data.today);
  const found = data.study
    .filter((s) => matches(search, s.title, s.subject) && (!filter || filter === s.kind))
    .sort((a, b) => b.day.localeCompare(a.day));
  const weak = done.filter((s) => (score([s]) ?? 100) < 60);
  const mocks = done.filter((s) => s.kind === "Mock");
  const accuracy = score(done);
  return (
    <div className="stack">
      <Title
        name="GATE Preparation"
        description="Plan topics, log practice and review mock results."
        add={{ section: "study" }}
        label="Add study entry"
      />
      <GateStudio>
        <div className="split">
          <Panel
            title="Study activity"
            icon={GraduationCap}
            action={<More tab="calendar" text="Study calendar" />}
          >
            <StudyTrend />
          </Panel>
          <Panel title="Daily target" icon={Clock3} action={<More tab="settings" text="Edit target" />}>
            <div className="trend-meta">
              <strong>{total} min</strong>
              <span>of {data.preferences.target} minutes</span>
            </div>
            <Bar value={(total * 100) / data.preferences.target} />
            <div className="facts">
              <span>
                Accuracy<b>{accuracy === null ? "—" : accuracy + "%"}</b>
              </span>
              <span>
                Revisions<b>{done.filter((s) => s.kind === "Revision").length}</b>
              </span>
              <span>
                Mock tests<b>{mocks.length}</b>
              </span>
            </div>
            <small>Accuracy includes all completed, scored entries.</small>
          </Panel>
          <Panel title="Subject progress">
            {subjects.map((s) => {
              const entries = data.study.filter((i) => i.subject === s && i.kind === "Topic");
              const complete = entries.filter((e) => e.completed).length;
              return (
                <div className="subject" key={s}>
                  <div className="row">
                    {s}
                    <small>
                      {complete}/{entries.length} topics
                    </small>
                  </div>
                  {entries.length > 0 && <Bar value={(complete * 100) / entries.length} />}
                </div>
              );
            })}
            {!subjects.length && <Empty>Log a topic to track completion by subject.</Empty>}
          </Panel>
          <Panel title="Mock results & weak topics">
            {mocks.map((m) => (
              <div className="record" key={m.id}>
                {m.title}
                <small>
                  {m.correct}/{m.questions} · {score([m])}%
                </small>
              </div>
            ))}
            {!mocks.length && <Empty>No completed mock tests.</Empty>}
            <p className="muted text-sm mt-4">Below 60% accuracy</p>
            {weak.length ? (
              weak.map((s) => (
                <button
                  className="record"
                  key={s.id}
                  onClick={() => edit({ section: "study", item: s })}
                >
                  {s.subject} · {s.title}
                  <Status>{score([s])}%</Status>
                </button>
              ))
            ) : (
              <small>No entries flagged.</small>
            )}
          </Panel>
        </div>
        <Panel title="Study history & schedule" icon={ListChecks}>
          <div className="filters">
            <Search placeholder="Find a topic or subject" />
            <Filter name="All entries" options={sessions} value={filter} change={setFilter} />
          </div>
          {found.map((s) => (
            <button className="record" key={s.id} onClick={() => edit({ section: "study", item: s })}>
              <span className="grow">
                {s.title}
                <small>
                  {s.subject} · {s.kind} · {pretty(s.day)} · {s.minutes} min
                </small>
              </span>
              <Status>{s.completed ? "Complete" : "Planned"}</Status>
              <Pencil size={15} />
            </button>
          ))}
          {!found.length && <Empty>No entries to show.</Empty>}
        </Panel>
      </GateStudio>
    </div>
  );
}

export function References({ rbiOnly = false }: { rbiOnly?: boolean }) {
  const { data, edit, run, busy, search } = useCenter();
  const [category, setCategory] = useState(""),
    [kind, setKind] = useState(""),
    [saved, setSaved] = useState(false);
  const found = (rbiOnly ? rbi(data) : data.sources)
    .filter(
      (s) =>
        matches(search, s.title, s.source, s.tags, s.notes) &&
        (!category || category === s.category) &&
        (!kind || kind === s.kind) &&
        (!saved || s.saved),
    )
    .sort((a, b) => (b.published || "").localeCompare(a.published || ""));
  function toggle(s: Source) {
    const { title, category, kind, source, url, published, tags, notes, saved } = s;
    void run("/dashboard/sources/" + s.id, "PUT", {
      title,
      category,
      kind,
      source,
      url,
      published,
      tags,
      notes,
      saved: !saved,
    });
  }
  return (
    <div className="stack">
      <Title
        name={rbiOnly ? "RBI Intelligence" : "Saved references"}
        description={
          rbiOnly
            ? "Your economics and policy reading list, ordered by publication date."
            : "Catalog document metadata, articles and notes. No file contents are uploaded here."
        }
        add={{
          section: "sources",
          defaults: { category: category || (rbiOnly ? topics[0] : "General") },
        }}
        label="Add reference"
      />
      {rbiOnly && (
        <Offline>
          Publication feeds are disconnected. All references are user-supplied and unverified.
        </Offline>
      )}
      <Panel
        title={rbiOnly ? "Research feed" : "Reference catalog"}
        icon={rbiOnly ? Landmark : BookMarked}
      >
        <div className="filters">
          <Search placeholder="Search title, source or tag" />
          <Filter
            name="All categories"
            options={rbiOnly ? topics : sourceCategories}
            value={category}
            change={setCategory}
          />
          <Filter name="All formats" options={kinds} value={kind} change={setKind} />
          <button className="outline" aria-pressed={saved} onClick={() => setSaved(!saved)}>
            <Star />
            Saved only
          </button>
        </div>
        {!found.length && (
          <Empty icon={BookMarked}>No references to show. Add a source or change your filters.</Empty>
        )}
        {found.map((s) => (
          <details key={s.id}>
            <summary>
              {s.title} {s.saved && "★"}{" "}
              <Status>{s.kind === "AI analysis" ? "AI analysis · unverified" : s.category}</Status>
              <small>
                {s.source} ·{" "}
                {s.published
                  ? pretty(s.published, { day: "numeric", month: "short", year: "numeric" })
                  : "Publication date unknown"}
              </small>
            </summary>
            <div className="detail">
              <p>
                {s.kind} · {s.category} · User supplied, unverified
              </p>
              {s.tags && <p>Tags · {s.tags}</p>}
              <p>{s.notes || "No notes saved."}</p>
              <LinkOut url={s.url}>Open original source</LinkOut>
              <div className="actions">
                <button className="outline" disabled={busy} onClick={() => toggle(s)}>
                  <Star />
                  {s.saved ? "Unsave" : "Save"}
                </button>
                <button className="outline" onClick={() => edit({ section: "sources", item: s })}>
                  <Pencil />
                  Edit reference
                </button>
              </div>
            </div>
          </details>
        ))}
      </Panel>
    </div>
  );
}

export function Developer() {
  const { data, edit } = useCenter();
  const tasks = data.tasks.filter((t) => t.category === "Development");
  return (
    <div className="stack">
      <Title
        name="Developer Intelligence"
        description="Track your portfolio and coding tasks."
        add={{ section: "projects" }}
        label="Add project"
      />
      <Offline>
        GitHub disconnected. Repository activity, commits and pull request summaries are unavailable.
      </Offline>
      <div className="split">
        <Panel title="Portfolio projects" icon={CodeXml}>
          {data.projects.map((p) => (
            <article key={p.id} className="detail">
              <div className="row">
                <h3>
                  {p.title} · {p.progress}%
                </h3>
                <button
                  className="icon"
                  aria-label={"Edit " + p.title}
                  onClick={() => edit({ section: "projects", item: p })}
                >
                  <Pencil />
                </button>
              </div>
              <Bar value={p.progress} />
              <p>{p.stack || "No technologies listed."}</p>
              <div className="actions">
                <LinkOut url={p.url}>Repository</LinkOut>
                <LinkOut url={p.documentation}>Documentation</LinkOut>
              </div>
            </article>
          ))}
          {!data.projects.length && (
            <Empty icon={CodeXml}>Add a project to record its stack, links and progress.</Empty>
          )}
        </Panel>
        <Panel title="Coding tasks" icon={ListChecks} action={<More tab="tasks" />}>
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
          {!tasks.length && <Empty>No coding tasks yet.</Empty>}
          <button
            className="soft-add"
            onClick={() => edit({ section: "tasks", defaults: { category: "Development" } })}
          >
            + Add coding task
          </button>
        </Panel>
      </div>
    </div>
  );
}
