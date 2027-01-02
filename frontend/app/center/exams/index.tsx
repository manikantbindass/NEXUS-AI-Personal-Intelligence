"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Atom,
  BookOpen,
  Building2,
  Compass,
  Globe2,
  BookMarked,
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
import { catalogue, findExams, authorityOf, stages, regions, type Exam } from "./catalog";
import { countries, countryName } from "./countries";
import { TestList } from "./practice";
import { LibraryView } from "./syllabus";
import { MyPlans, Planner, prefix, type Revision } from "./plan";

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

type View = "tests" | "explore" | "plans" | "build" | "library";
export default function ExamHub() {
  const { data, search, setSearch, run, busy, user } = useCenter();
  const preferred = data.preferences.exam_country ?? "IN";
  const [scope, setScope] = useState(countries.includes(preferred) ? preferred : "IN");
  const [institution, setInstitution] = useState("");
  const subjects = [
    ...new Set(data.study.filter((s) => s.subject.startsWith(prefix)).map((s) => s.subject)),
  ].sort();
  const [view, setView] = useState<View>(subjects.length ? "plans" : "explore");
  const [selected, select] = useState<Exam | null>(null);
  const [revision, revise] = useState<Revision | null>(null);
  const [chosen, choose] = useState("");
  const [field, setField] = useState("");
  const [stage, setStage] = useState("");
  const [region, setRegion] = useState("");
  const [limit, setLimit] = useState(12);
  const [notice, setNotice] = useState("");
  const options = useMemo(() => findExams("", "", "", "", scope), [scope]);
  const institutions = [...new Set(options.map(authorityOf).filter(Boolean))].sort();
  const fields = [...new Set(options.map((e) => e.field))].sort();
  const results = useMemo(
    () => findExams(search, field, stage, region, scope, institution),
    [search, field, stage, region, scope, institution],
  );
  const named = results.filter((e) => !e.template).length;
  function open(next: View, exam: Exam | null = null) {
    if (next !== "plans" && next !== "tests" && next !== "build" && revision?.keepTopics)
      revise({ ...revision, keepTopics: false });
    if (next === "plans" || next === "tests") revise(null);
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
    setInstitution("");
    setSearch("");
    setField("");
    setStage("");
    setRegion("");
    setLimit(12);
  }
  function destination(code: string) {
    reset();
    setScope(code);
    open("explore");
  }
  return (
    <div className="stack eh">
      <header className={view === "build" ? "eh-hero compact" : "eh-hero"}>
        <Sunrise />
        <div>
          <div className="eyebrow">{countryName(scope)} &nbsp; / &nbsp; Study planner</div>
          <h1>{view === "build" ? selected?.name || "Custom exam" : "Exam Hub"}</h1>
          {view !== "build" && (
            <p>
              Explore a syllabus, map your revision and try a paper. Turn your own notes into a practice test.
            </p>
          )}
        </div>
      </header>
      <div className="eh-nav">
        <button aria-pressed={view === "explore"} onClick={() => open("explore")}>
          <Compass />
          Explore
        </button>
        <button aria-pressed={view === "tests"} onClick={() => open("tests")}>
          <BookOpen />
          Practice tests
        </button>
        <button aria-pressed={view === "plans"} onClick={() => open("plans")}>
          <LibraryBig />
          My plans ({subjects.length})
        </button>
        <button aria-pressed={view === "library"} onClick={() => open("library")}>
          <BookMarked />
          My syllabi
        </button>
        <button aria-pressed={view === "build" && !selected} onClick={() => open("build")}>
          <PencilLine />
          Custom exam
        </button>
      </div>
      {revision && (
        <section className="box eh-line">
          <p>
            <strong>Updating {revision.subject.slice(prefix.length)}</strong> · {revision.slots.length}{" "}
            unfinished sessions.{" "}
            {view === "build"
              ? "Edit the topics, dates and study time below."
              : "Choose a new course or create a custom exam."}
          </p>
          <button className="outline" onClick={() => open("plans")}>
            Cancel changes
          </button>
        </section>
      )}
      {notice && (
        <p role="status" className="eh-success">
          {notice}
        </p>
      )}
      {view === "tests" && <TestList explore={() => open("explore")} />}
      {view === "explore" && (
        <>
          <div className="studio-quick">
            <span>Try a paper</span>
            {(scope === "IN"
              ? ["JEE Main", "JEE Advanced", "NEET UG", "IBPS PO", "UPSC Civil Services", "GATE CS"]
              : options
                  .filter((e) => !e.template)
                  .slice(0, 5)
                  .map((e) => e.name)
            ).map((name) => {
              const item = options.find((e) => e.name === name);
              return (
                item && (
                  <button key={name} onClick={() => open("build", item)}>
                    {name}
                  </button>
                )
              );
            })}
          </div>
          <section className="eh-dest" aria-label="Exam destinations">
            <div className="eh-line">
              <h2>
                <Globe2 />
                Study destination
              </h2>
              <div className="eh-picks">
                {[
                  ["IN", "India"],
                  ["WORLD", "International"],
                  ["EUROPE", "Europe"],
                ].map(([key, label]) => (
                  <button key={key} aria-pressed={scope === key} onClick={() => destination(key)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="eh-dest-fields">
              <label>
                Country or territory
                <select value={scope} onChange={(e) => destination(e.target.value)}>
                  <option value="WORLD">All international tracks</option>
                  <option value="EUROPE">Europe</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>
                      {countryName(c)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Institution or exam body
                <select value={institution} onChange={(e) => filter(setInstitution)(e.target.value)}>
                  <option value="">All institutions</option>
                  {institutions.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              {countries.includes(scope) && scope !== preferred && user.role === "owner" && (
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => run("/dashboard/preferences", "PUT", { exam_country: scope })}
                >
                  Remember country
                </button>
              )}
            </div>
          </section>
          <div className="eh-find">
            <label>
              <Search size={18} />
              <input
                aria-label="Search exams"
                type="search"
                placeholder={
                  scope === "IN" ? "Search UPSC, law, PSU, banking…" : "Search exams or institutions…"
                }
                value={search}
                onChange={(e) => filter(setSearch)(e.target.value)}
              />
            </label>
            <Filter
              name="All stages"
              value={stage}
              options={stages.filter((s) => options.some((e) => e.stage === s))}
              change={filter(setStage)}
            />
            <Filter name="All fields" value={field} options={fields} change={filter(setField)} />
            {scope === "IN" ? (
              <Filter name="State or UT" value={region} options={regions} change={filter(setRegion)} />
            ) : (
              <button className="outline" onClick={() => open("build")}>
                Add institution exam
              </button>
            )}
          </div>
          <div className="eh-line">
            <span role="status">
              {named} study tracks
              {results.length > named ? " · " + (results.length - named) + " templates" : ""}
            </span>
            {(field || stage || region || search || institution) && (
              <button className="more" onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
          <small>
            {scope !== "IN" &&
            !options.some((e) => !e.template && e.country === scope) &&
            countries.includes(scope)
              ? "No named local track yet. Choose a template or add your own institution and syllabus."
              : "Open a track for syllabus details. Confirm availability and dates with the exam body. Multi-country tests may not be available locally."}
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
                    {exam.country ? countryName(exam.country) + " · " : ""}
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
      {view === "library" && <LibraryView onPlan={(exam) => open("build", exam)} />}
      {view === "build" && (
        <Planner
          key={selected?.name ?? "custom"}
          revision={revision}
          changeCourse={() => {
            reset();
            if (revision) revise({ ...revision, keepTopics: false });
            open("explore");
          }}
          exam={selected}
          scope={scope}
          showTests={() => open("tests")}
          initialName={
            revision?.keepTopics
              ? revision.subject.slice(prefix.length)
              : selected?.template && selected.country
                ? countryName(selected.country) + " · " + selected.name
                : (selected?.name ?? search.trim().slice(0, 72))
          }
          back={() => {
            if (revision) revise({ ...revision, keepTopics: false });
            open(selected?.personal ? "library" : "explore");
          }}
          saved={(name) => {
            choose(name);
            open("plans");
            setNotice(name.slice(prefix.length) + " saved to your study calendar.");
          }}
        />
      )}
      {view === "plans" && (
        <MyPlans
          revise={(draft) => {
            reset();
            choose(draft.subject);
            const name = draft.subject.slice(prefix.length);
            const course = catalogue.find((e) => !e.template && e.name === name);
            revise(draft.slots.length ? draft : null);
            if (draft.keepTopics) {
              setScope(course?.country ?? "IN");
              if (!course) setSearch(name);
              open("build", course ?? null);
            } else open("explore");
          }}
          subjects={subjects}
          chosen={chosen}
          choose={choose}
          explore={() => open("explore")}
        />
      )}
    </div>
  );
}
