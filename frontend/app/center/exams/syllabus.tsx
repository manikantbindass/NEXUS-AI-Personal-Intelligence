import { useState } from "react";
import { BookMarked, BookOpenText, BookmarkPlus, Library, ArrowUpRight } from "lucide-react";
import { useCenter, type Source } from "../data";
import { LinkOut } from "../ui";
import { authorityOf, type Exam } from "./catalog";
import { countries, countryName } from "./countries";
import { reviewedMaterial } from "./reviewed";
import { guideFor } from "./guides";

export function syllabusNotes(sources: Source[]) {
  return sources.filter(
    (s) =>
      s.category === "General" &&
      s.kind === "Personal notes" &&
      /^Exam Hub · [A-Z]{2}$/.test(s.tags) &&
      countries.includes(s.tags.slice(-2)),
  );
}
export function asExam(source: Source): Exam {
  return {
    country: source.tags.slice(-2),
    name: source.title,
    field: "My syllabus",
    stage: "Personal",
    aliases: "",
    topics: source.notes.split("\n").filter(Boolean),
    institution: source.source,
    personal: true,
  };
}
export function Syllabus({
  exam,
  topics,
  setTopics,
}: {
  exam: Exam;
  topics: string[];
  setTopics: (s: string) => void;
}) {
  const guide = guideFor(exam);
  const review = exam.personal || exam.template ? undefined : reviewedMaterial(exam.name);
  const units = guide?.units ?? review?.units;
  const { go } = useCenter();
  const selected = new Set(topics);
  return (
    <section className="box eh-syllabus">
      <div className="eh-line">
        <h2>
          <BookOpenText />
          Syllabus · {exam.name}
        </h2>
        <span className="eh-badge">
          {exam.personal
            ? "Personal notes"
            : (review?.kind ?? (guide ? "Authority link" : "Suggested outline"))}
        </span>
      </div>
      <p className="muted">
        {[countryName(exam.country ?? "IN"), exam.region, authorityOf(exam)].filter(Boolean).join(" · ")}
      </p>
      {review && !guide && (
        <p>
          <strong>{review.label}</strong> · Current official link unverified.
        </p>
      )}
      <p>
        {guide?.note ??
          review?.note ??
          (exam.personal
            ? "These are your saved notes. Check them against the latest notice."
            : "Current official syllabus unverified. Use this practice outline as a starting point and confirm your year and paper with the exam authority or institution.")}
      </p>
      {units && (
        <ul>
          {units.map((unit) => (
            <li key={unit}>{unit}</li>
          ))}
        </ul>
      )}
      {guide && (
        <div className="eh-references">
          <LinkOut url={guide.url}>{guide.label}</LinkOut>
          {guide.sections && (
            <details>
              <summary>
                {review
                  ? "Related exam documents"
                  : exam.name.endsWith("· GATE route")
                    ? "Employer history"
                    : "GATE 2027 · related syllabus links"}
              </summary>
              <ul>
                {guide.sections.map((ref) => (
                  <li key={ref.url}>
                    <LinkOut url={ref.url}>{ref.label}</LinkOut>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <small>
            Check the cycle and any corrections on the authority’s site. NEXUS practice questions are
            independent exercises.
          </small>
        </div>
      )}
      <h3>Choose topics for your plan</h3>
      <div className="eh-picks">
        {[...new Set(exam.topics)].map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={selected.has(t)}
            onClick={() => {
              if (selected.has(t)) selected.delete(t);
              else selected.add(t);
              setTopics([...selected].join(", "));
            }}
          >
            {selected.has(t) ? "✓ " : "+ "}
            {t}
          </button>
        ))}
      </div>
      {exam.field === "PSU recruitment" && (
        <button className="more" onClick={() => go("gate")}>
          Open GATE Preparation <ArrowUpRight size={15} />
        </button>
      )}
    </section>
  );
}

export function LibraryView({ onPlan }: { onPlan: (exam: Exam) => void }) {
  const { data, edit } = useCenter();
  const saved = syllabusNotes(data.sources);
  return (
    <section className="box eh-syllabus">
      <h2>
        <Library />
        My syllabi
      </h2>
      <p className="muted">
        Save a personal copy from an exam or add your institution’s own list with Custom exam. These notes
        also appear in Research Library.
      </p>
      {saved.length === 0 && <p>No personal syllabi saved yet.</p>}
      {saved.map((s) => {
        const entry = asExam(s);
        return (
          <div className="eh-line eh-saved" key={s.id}>
            <div>
              <strong>{s.title}</strong>
              <small>
                {countryName(entry.country!)} · {s.source}
              </small>
            </div>
            <div className="eh-picks">
              <button onClick={() => onPlan(entry)}>View syllabus</button>
              <button onClick={() => edit({ section: "sources", item: s })}>Edit notes</button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export function SaveSyllabus({
  exam,
  scope,
  name,
  topics,
}: {
  exam: Exam | null;
  scope: string;
  name: string;
  topics: string[];
}) {
  const { data, busy, run, user } = useCenter();
  const [institution, setInstitution] = useState(exam ? authorityOf(exam) : "");
  const [country, setCountry] = useState(
    exam?.country && countries.includes(exam.country) ? exam.country : countries.includes(scope) ? scope : "",
  );
  const [error, setError] = useState(false);
  const tag = "Exam Hub · " + country;
  const notes = topics.join("\n");
  const duplicate = syllabusNotes(data.sources).some(
    (s) => s.title === name && s.source === institution.trim() && s.tags === tag && s.notes === notes,
  );
  async function save() {
    setError(
      !(await run("/dashboard/sources", "POST", {
        title: name,
        category: "General",
        kind: "Personal notes",
        source: institution.trim(),
        tags: tag,
        notes,
        saved: true,
      })),
    );
  }
  return (
    <details className="eh-save" open={!exam || exam.template}>
      <summary>
        <BookMarked size={17} />
        Save a personal syllabus
      </summary>
      <p className="muted">
        Keep the exam name and selected topics in My syllabi, independently of this calendar block.
      </p>
      <label>
        Institution country or territory
        <select value={country} onChange={(e) => setCountry(e.target.value)}>
          <option value="">Select country</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {countryName(c)}
            </option>
          ))}
        </select>
      </label>
      <label>
        School, academy, university or authority
        <input
          maxLength={180}
          value={institution}
          placeholder="Your institution"
          onChange={(e) => setInstitution(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="outline"
        disabled={
          user.role !== "owner" ||
          busy ||
          !name ||
          !topics.length ||
          !institution.trim() ||
          !country ||
          duplicate ||
          notes.length > 3000
        }
        onClick={save}
      >
        <BookmarkPlus size={16} />
        {duplicate ? "Saved in My syllabi" : "Save syllabus"}
      </button>
      {error && (
        <p className="eh-alert" role="alert">
          Unable to save your syllabus. Review the fields and try again.
        </p>
      )}
    </details>
  );
}
