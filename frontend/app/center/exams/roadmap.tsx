import { ArrowUpRight } from "lucide-react";
import type { Exam } from "./catalog";

const guides: Record<string, string> = {
  "JEE Main":
    "Alternate numerical entries with single-answer sets. Check units and estimate the order of magnitude before calculating.",
  "JEE Advanced":
    "Work one multi-concept problem without looking at the options. Test every choice separately, then solve it a second way.",
  "NEET UG":
    "Label a biology diagram from memory. Compare it with the text, then alternate short chemistry drills and timed physics calculations.",
  SAT: "Separate evidence questions from grammar errors. Rebuild a linear model from a table before checking the answer choices.",
  "UPSC Civil Services":
    "Connect a recent event to one syllabus heading. Draft a short argument with a counterpoint and a concrete example.",
  "GATE CS":
    "Trace a small input by hand. State the invariant, derive the time cost and test a boundary case.",
};
function approach(exam: Exam | null) {
  if (exam && !exam.personal && Object.hasOwn(guides, exam.name)) return guides[exam.name];
  if (exam?.field === "Banking & finance")
    return "Time a short data set and a reasoning puzzle separately. Outline a written response, then edit it for clarity and factual accuracy.";
  if (exam?.field === "Law")
    return "Separate the issue, rule, facts and conclusion. Change one fact, apply the rule again and explain whether the outcome changes.";
  if (exam?.stage === "PhD & research")
    return "Outline a research question, justify a method and practise defending it against an alternative explanation.";
  if (exam?.field === "Engineering")
    return "Derive the key relationship, work a numerical example, then change one assumption and repeat without notes.";
  return "Read a worked example, close your notes and reproduce the key steps. Write a second example and check it against the original.";
}
export function Roadmap({
  exam,
  title,
  topics,
  minutes,
  length,
  practice,
}: {
  exam: Exam | null;
  title: string;
  topics: string[];
  minutes: number;
  length: number;
  practice: () => void;
}) {
  const recall = Math.max(2, Math.round(minutes * 0.2));
  const stages = [
    [
      "01",
      "Choose a baseline",
      "Start with " +
        (topics[0] || "your hardest topic") +
        ". Try a sample before reading the solution. Mark each gap in your own words.",
    ],
    ["02", "Build recall", approach(exam)],
    [
      "03",
      "Sit a timed set",
      "On day " +
        (length - 1) +
        ", work without notes for " +
        minutes +
        " minutes. Flag uncertain answers and leave time to check them.",
    ],
    [
      "04",
      "Repair the gaps",
      "On day " +
        length +
        ", sort misses into knowledge, application and timing errors. Retry each missed idea without the key.",
    ],
  ];
  return (
    <section className="box map">
      <div className="eh-line">
        <div>
          <div className="eyebrow">Preparation roadmap · {length} days</div>
          <h2>{title}</h2>
        </div>
        <button className="outline" onClick={practice}>
          Try a paper <ArrowUpRight size={16} />
        </button>
      </div>
      <ol>
        {stages.map(([n, label, text]) => (
          <li key={n}>
            <b>{n}</b>
            <h3>{label}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <p>
        Daily rhythm · {recall} min recall / {minutes - recall * 2} min practice / {recall} min corrections
      </p>
      <small>
        Personalise the topics, duration and daily time below. Save the plan for calendar reminders inside
        NEXUS. Book an actual question set separately in Practice.
      </small>
    </section>
  );
}
