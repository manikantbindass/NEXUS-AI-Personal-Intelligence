import { useState } from "react";
import { useCenter } from "../data";
import { Panel, LinkOut } from "../ui";
import { type Base, type Profile, levels, difficulties, values, weekdays, csv } from "./data";

export function Configure({ base, initial, done }: { base: Base; initial?: Profile; done: () => void }) {
  const { busy, run } = useCenter();
  const [selected, set] = useState<Profile | undefined>(initial);
  const [paper, choose] = useState(initial?.paper || "");
  const [year, change] = useState(initial?.year || Number(base.today.slice(0, 4)) + 1);
  const p = selected;
  function load(item?: Profile) {
    set(item);
    choose(item?.paper || "");
    change(item?.year || Number(base.today.slice(0, 4)) + 1);
  }
  return (
    <Panel title="Exam profile">
      <div className="career-stack">
        {base.profiles.length > 0 && (
          <div className="filters">
            {base.profiles.map((x) => (
              <button className="outline" key={x.paper + x.year} onClick={() => load(x)}>
                {x.paper} · {x.year}
              </button>
            ))}
            <button className="outline" onClick={() => load()}>
              New profile
            </button>
          </div>
        )}
        <p>
          Choose your paper and year. Progress stays separate for each combination. Your original study
          log and calendar stay shared.
        </p>
        <form
          className="career-stack"
          key={p ? p.paper + p.year : "new"}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = values(form);
            if (
              await run("/gate/profile", "PUT", {
                ...f,
                year,
                paper,
                exam: f.exam || null,
                days: new FormData(form).getAll("days").map(Number),
                hours: Number(f.hours),
                block: Number(f.block),
                target_score: f.target_score ? Number(f.target_score) : null,
                target_marks: f.target_marks ? Number(f.target_marks) : null,
                structure: csv(f.structure),
                intervals: csv(f.intervals).map(Number),
                busy: csv(f.busy),
                revision_target: Number(f.revision_target),
                scheduled: !!f.scheduled,
                weekly_day: Number(f.weekly_day),
              })
            )
              done();
          }}
        >
          <div className="career-grid">
            <label>
              Exam year
              <input
                type="number"
                min={1990}
                max={2100}
                required
                value={year || ""}
                onChange={(e) => change(Number(e.target.value))}
              />
            </label>
            <label>
              Paper code
              <input
                required
                list="gate-papers"
                maxLength={6}
                pattern="[A-Z][A-Z0-9]{1,5}"
                value={paper}
                placeholder="Choose or type a code"
                onChange={(e) => choose(e.target.value.toUpperCase())}
              />
            </label>
            <datalist id="gate-papers">
              {Object.entries(base.papers).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </datalist>
            <label>
              Discipline or paper name
              <input
                name="discipline"
                required
                key={paper}
                defaultValue={p?.paper === paper ? p.discipline : base.papers[paper] || ""}
                maxLength={80}
              />
            </label>
            <label>
              Preparation start
              <input type="date" name="start" required defaultValue={p?.start || base.today} />
            </label>
            <label>
              Exam date · optional
              <input
                type="date"
                name="exam"
                key={year + paper}
                defaultValue={p?.year === year && p.paper === paper ? p.exam || "" : ""}
              />
            </label>
            <label>
              Hours available each day
              <input
                name="hours"
                type="number"
                required
                min=".25"
                max="16"
                step=".25"
                defaultValue={p?.hours ?? 2}
              />
            </label>
          </div>
          {year === 2027 && base.dates[paper] && (
            <p>
              Published dates · {base.dates[paper].join(" or ")}. Check your assigned session before
              entering a date. <LinkOut url={base.schedule_url}>IIT Madras schedule</LinkOut>
            </p>
          )}
          <p>
            {[2026, 2027].includes(year) && base.papers[paper]
              ? "Includes the sourced subject map and General Aptitude."
              : "CS and DA maps cover 2026 and 2027. Other papers can use manual imports. General Aptitude is available for those two years."}
          </p>
          <div className="filters">
            {weekdays.map((d, i) => (
              <label className="toggle-field" key={d}>
                <input
                  type="checkbox"
                  name="days"
                  value={i}
                  defaultChecked={p ? p.days.includes(i) : true}
                />
                {d}
              </label>
            ))}
          </div>
          <div className="career-grid">
            <label>
              Level
              <select name="level" defaultValue={p?.level}>
                {levels.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Difficulty
              <select name="difficulty" defaultValue={p?.difficulty || "Medium"}>
                {difficulties.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Preferred language · lessons in English
              <input name="language" required defaultValue={p?.language || "English"} />
            </label>
            <label>
              Target marks / 100
              <input
                type="number"
                name="target_marks"
                min="0"
                max="100"
                step=".01"
                defaultValue={p?.target_marks ?? ""}
              />
            </label>
            <label>
              Target score / 1000
              <input
                type="number"
                name="target_score"
                min="0"
                max="1000"
                defaultValue={p?.target_score ?? ""}
              />
            </label>
            <label>
              Strong subjects
              <input name="strong" defaultValue={p?.strong} placeholder="Comma separated" />
            </label>
            <label>
              Weak subjects
              <input name="weak" defaultValue={p?.weak} placeholder="Comma separated" />
            </label>
            <label>
              Block length in minutes
              <input
                name="block"
                type="number"
                required
                min="10"
                max="180"
                defaultValue={p?.block ?? 45}
              />
            </label>
            <label>
              Session order · reorder or remove steps
              <textarea
                name="structure"
                required
                defaultValue={
                  p?.structure.join(", ") || "Concept, Example, Practice, Error review, Revision"
                }
              />
            </label>
            <label>
              Unavailable dates
              <input
                name="busy"
                placeholder="YYYY-MM-DD, YYYY-MM-DD"
                defaultValue={p?.busy.join(", ")}
              />
            </label>
            <label>
              Revision gaps in days
              <input
                name="intervals"
                required
                defaultValue={p?.intervals.join(", ") || "1, 3, 7, 14, 30"}
              />
            </label>
            <label>
              Daily revision target
              <input
                name="revision_target"
                type="number"
                required
                min="1"
                max="20"
                defaultValue={p?.revision_target ?? 3}
              />
            </label>
            <label>
              Daily report · {base.timezone}
              <input type="time" name="at" required defaultValue={p?.at || "07:00"} />
            </label>
            <label>
              Weekly report day
              <select name="weekly_day" defaultValue={p?.weekly_day ?? 2}>
                {weekdays.map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="toggle-field">
            <input type="checkbox" name="scheduled" defaultChecked={p?.scheduled} />
            Generate reports while the local API is running
          </label>
          <button disabled={busy} className="primary">
            Save and use profile
          </button>
        </form>
      </div>
    </Panel>
  );
}
