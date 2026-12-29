"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Atom,
  BookOpen,
  Building2,
  Compass,
  GraduationCap,
  Landmark,
  LibraryBig,
  PencilLine,
  Scale,
  Search,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { useCenter } from "../data";
import { Filter } from "../ui";
import { findExams, fields, stages, regions, type Exam } from "./catalog";
import { MyPlans, Planner, prefix } from "./plan";

const icons: Record<string, LucideIcon> = {
  "Civil services": Landmark,
  "Health sciences": Stethoscope,
  Engineering: Atom,
  University: GraduationCap,
  Law: Scale,
  School: BookOpen,
  "Banking & finance": Building2,
};
function Sunrise() {
  return (
    <svg className="eh-art" viewBox="0 0 460 206" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sunrise" x2="0" y2="1">
          <stop stopColor="#fff0b7" />
          <stop offset="1" stopColor="#ea955d" />
        </linearGradient>
        <pattern id="pillars" width="40" height="90" patternUnits="userSpaceOnUse" y="130">
          <path fill="#153e39" stroke="#6ca295" d="M0 0h40v90h-4V30Q36 15 20 8Q4 15 4 30v60H0Z" />
        </pattern>
      </defs>
      <g stroke="#d3c897" strokeWidth=".8" opacity=".48">
        {[82, 96, 125, 169].map((r) => (
          <circle key={r} cx="258" cy="128" r={r} />
        ))}
        <path d="M60 128H450M258 0V150M163 33l171 171M353 33L182 204" strokeDasharray="2 6" />
      </g>
      <circle cx="258" cy="128" r="68" fill="url(#sunrise)" />
      <g stroke="#efe5bd" strokeLinecap="round" strokeWidth="1.6">
        <path d="M114 71q9 -3 14 4q3 -9 13 -10M148 50q5 -1 9 3q3 -6 8 -6M352 79q7 -2 12 4q2 -8 12 -9" />
      </g>
      <path fill="#41867b" d="M0 190Q125 69 230 141T460 62V210H0" />
      <path fill="#20564f" d="M30 210Q132 99 235 154T460 85V210" />
      <path fill="#0b2929" d="M0 206Q115 150 202 182T460 133V210" />
      <path fill="url(#pillars)" d="M60 130h400v80H60z" />
      <path d="M60 130h400M60 127h400" stroke="#9dc4a9" />
      <g fill="#103732" stroke="#c4bc88" strokeWidth="1.3">
        <path d="M174 207v-82h9v-7h150v7h9v82h-50v-36q0-21-34-34q-34 13-34 34v36z" />
        <path d="M199 118v-11h118v11zM208 107q0-22 50-43q50 21 50 43zM258 65V49" />
        <path d="M187 196v-42q0-11 10-15q10 4 10 15v42zM309 196v-42q0-11 10-15q10 4 10 15v42z" />
      </g>
      <path d="M230 107Q230 86 258 64Q286 86 286 107M258 64v43M174 125h168" stroke="#c4bc88" />
    </svg>
  );
}

type View = "explore" | "plans" | "build";
export default function ExamHub() {
  const { data, search, setSearch } = useCenter();
  const subjects = [
    ...new Set(data.study.filter((s) => s.subject.startsWith(prefix)).map((s) => s.subject)),
  ].sort();
  const [view, setView] = useState<View>(subjects.length ? "plans" : "explore");
  const [selected, select] = useState<Exam | null>(null);
  const [chosen, choose] = useState("");
  const [field, setField] = useState("");
  const [stage, setStage] = useState("");
  const [region, setRegion] = useState("");
  const [limit, setLimit] = useState(12);
  const [notice, setNotice] = useState("");
  const results = useMemo(() => findExams(search, field, stage, region), [search, field, stage, region]);
  const named = results.filter((e) => !e.template).length;
  function open(next: View, exam: Exam | null = null) {
    select(exam);
    setView(next);
    setNotice("");
    window.scrollTo(0, 0);
  }
  function filter(setter: (s: string) => void) {
    return (s: string) => {
      setter(s);
      setLimit(12);
    };
  }
  function reset() {
    setSearch("");
    setField("");
    setStage("");
    setRegion("");
    setLimit(12);
  }
  return (
    <div className="stack eh">
      <header className="eh-hero">
        <Sunrise />
        <div>
          <div className="eyebrow">India &nbsp; / &nbsp; Study planner</div>
          <h1>Exam Hub</h1>
          <p>From Class 6 to PhD and public service. Pick an exam, plan your week and track each revision.</p>
        </div>
      </header>
      <div className="eh-nav">
        <button aria-pressed={view === "explore"} onClick={() => open("explore")}>
          <Compass />
          Explore
        </button>
        <button aria-pressed={view === "plans"} onClick={() => open("plans")}>
          <LibraryBig />
          My plans ({subjects.length})
        </button>
        <button aria-pressed={view === "build" && !selected} onClick={() => open("build")}>
          <PencilLine />
          Custom exam
        </button>
      </div>
      {notice && (
        <p role="status" className="eh-success">
          {notice}
        </p>
      )}
      {view === "explore" && (
        <>
          <div className="eh-find">
            <label>
              <Search size={18} />
              <input
                aria-label="Search exams"
                type="search"
                placeholder="Search UPSC, Class 10, AIIMS…"
                value={search}
                onChange={(e) => filter(setSearch)(e.target.value)}
              />
            </label>
            <Filter name="All stages" value={stage} options={stages} change={filter(setStage)} />
            <Filter name="All fields" value={field} options={fields} change={filter(setField)} />
            <Filter name="State or UT" value={region} options={regions} change={filter(setRegion)} />
          </div>
          <div className="eh-line">
            <span role="status">
              {named} exam tracks · {results.length - named} regional templates
            </span>
            {(field || stage || region || search) && (
              <button className="more" onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
          <small>
            Regional templates are personal study outlines. Confirm local availability with your board or
            recruiting body.
          </small>
          <div className="eh-grid">
            {results.slice(0, limit).map((exam) => {
              const Icon = icons[exam.field] ?? BookOpen;
              const planned = subjects.includes(prefix + exam.name);
              return (
                <button
                  className="eh-tile"
                  key={exam.name}
                  aria-label={"Plan " + exam.name}
                  onClick={() => open("build", exam)}
                >
                  <span className="eh-meta">
                    <Icon size={19} />
                    {exam.field}
                    <ArrowUpRight size={17} />
                  </span>
                  <strong>{exam.name}</strong>
                  <span className="muted">{exam.topics.slice(0, 3).join(" · ")}</span>
                  <span className="eh-foot">
                    {exam.stage} {exam.template ? " · Template" : exam.region ? " · " + exam.region : ""}
                    {planned ? " · Planned" : ""}
                  </span>
                </button>
              );
            })}
          </div>
          {limit < results.length && (
            <button className="outline" onClick={() => setLimit(limit + 12)}>
              Show more exams
            </button>
          )}
          <div className="eh-line box">
            <div>
              <h2>{results.length ? "Missing your exam?" : "No matches"}</h2>
              <p className="muted">
                Add your school, university, trade test or recruitment paper with your own topics.
              </p>
            </div>
            <button className="primary" onClick={() => open("build")}>
              Create a custom plan
            </button>
          </div>
        </>
      )}
      {view === "build" && (
        <Planner
          key={selected?.name ?? "custom"}
          exam={selected}
          initialName={selected?.name ?? search.trim().slice(0, 72)}
          back={() => open("explore")}
          saved={(name) => {
            choose(name);
            open("plans");
            setNotice(name.slice(prefix.length) + " saved to your study calendar.");
          }}
        />
      )}
      {view === "plans" && (
        <MyPlans subjects={subjects} chosen={chosen} choose={choose} explore={() => open("explore")} />
      )}
    </div>
  );
}
