"use client";

import { useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  FileSearch,
  GraduationCap,
  Landmark,
  LockKeyhole,
  Plus,
  ShieldCheck,
  ListChecks,
} from "lucide-react";
import Brand from "../brand";
import { plans } from "../plans";

const tools = [
  [
    FileSearch,
    "Research & knowledge",
    "Search your PDFs for a phrase, open the matching page and save a source with your notes. Your library keeps the original document close when you need to check a claim.",
  ],
  [
    BriefcaseBusiness,
    "Career planning",
    "Track openings, compare role requirements with your skills and keep interview preparation next to each application. You decide when to submit.",
  ],
  [
    GraduationCap,
    "Exam Hub & GATE preparation",
    "Plan revision from Class 6 to PhD, including JEE, NEET, CUET, UPSC and state services. Build your study calendar, log scores or open GATE for timed practice.",
  ],
  [
    Landmark,
    "RBI Grade B",
    "Organise banking and economics reading by topic. Keep the publisher and date with each entry, then use saved material for revision.",
  ],
  [
    Code2,
    "Developer workspace",
    "Organise coding tasks and review project activity. Connect an eligible GitHub account separately to check repositories and follow pull requests.",
  ],
  [
    ListChecks,
    "Tasks & workflows",
    "Turn a finding into a task, add a due date and follow its progress. Review proposed actions before a connected service sends a message or changes your calendar.",
  ],
] as const;
const questions = [
  [
    "Do I need a card to try NEXUS?",
    "No. Create an account with your name, email and password. Your seven days start immediately. There is no payment request, mandate or automatic renewal.",
  ],
  [
    "What happens on day eight?",
    "Workspace access pauses. You can still sign in and check your membership. This personal demo cannot accept payments. The plans above show proposed prices only.",
  ],
  [
    "Can I connect my own accounts?",
    "Sign in with email first. Available sign-in methods appear in Settings. Connecting email, calendar or developer data is separate and requires permission. Availability depends on operator configuration.",
  ],
  [
    "Does NEXUS act on my behalf?",
    "NEXUS can organise research and prepare drafts. You review sensitive actions such as sending email or adding an event before they run. You submit job applications yourself.",
  ],
  [
    "Where do I find the source of an answer?",
    "In the Research workspace, open a search result to see the relevant passage and its page. Use the linked source to verify the original wording.",
  ],
] as const;

export default function Sections({ start }: { start: () => void }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <section className="nl-section tour" id="tour">
        <div className="nl-inner tour-row">
          <div>
            <p className="nl-label">The walkthrough</p>
            <h2>
              From a question
              <br />
              to a <em>clear next step.</em>
            </h2>
            <p>
              Follow a short example from the morning briefing to a saved passage and a revision
              task. Each step stays connected to the work that prompted it.
            </p>
            <a href="#features" className="nl-link">
              Explore the tools <ArrowUpRight size={17} />
            </a>
          </div>
          <video
            controls
            muted
            playsInline
            preload="metadata"
            poster="/tour-cover.webp"
            aria-label="Silent illustrative tour of a briefing, PDF source and study task"
          >
            <source src="/nexus-tour.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
      <section className="nl-section" id="features">
        <div className="nl-inner">
          <p className="nl-label">Explore the workspace</p>
          <h2>
            Six ways to <em>get moving.</em>
          </h2>
          <div className="tool-grid">
            {tools.map(([Icon, title, description], i) => (
              <article key={title}>
                <Icon strokeWidth={1.4} />
                <h3>{title}</h3>
                <p>{description}</p>
                <span aria-hidden="true">0{i + 1}</span>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="nl-section safety" id="privacy">
        <div className="nl-inner tour-row">
          <div className="shield-art" aria-hidden="true">
            <i />
            <i />
            <i />
            <ShieldCheck size={86} strokeWidth={1} />
          </div>
          <div>
            <p className="nl-label">Privacy & control</p>
            <h2>
              You have the <em>final say.</em>
            </h2>
            <p>
              Keep your tasks, study history and documents in your own workspace. NEXUS checks
              account access on the server. Connected credentials are encrypted.
            </p>
            <p>
              When a workflow proposes an external action, review the details first. Approve it,
              decline it or come back later.
            </p>
          </div>
        </div>
      </section>
      <section className="nl-section" id="pricing">
        <div className="nl-inner">
          <p className="nl-label">Pricing preview</p>
          <h2>
            Start with <em>seven free days.</em>
          </h2>
          <p>
            Explore the personal demo with no card and no automatic charges. Paid plans are a
            preview. Checkout is disabled.
          </p>
          <div className="price-row">
            {plans.map((plan) => (
              <article key={plan.id}>
                <h3>{plan.name}</h3>
                <p className="nl-price">
                  {plan.id === "monthly" && <s>₹299</s>}₹{plan.first}
                </p>
                <p>{plan.period}</p>
                <div>{plan.renew}</div>
              </article>
            ))}
          </div>
          <button className="nl-solid" onClick={start}>
            Start free trial <ArrowUpRight size={17} />
          </button>
        </div>
      </section>
      <section className="nl-section" id="faq">
        <div className="nl-inner tour-row">
          <div>
            <p className="nl-label">FAQ</p>
            <h2>
              A few <em>answers.</em>
            </h2>
          </div>
          <div>
            {questions.map(([title, answer], i) => (
              <div className="nl-faq" key={title}>
                <button
                  aria-expanded={open === i}
                  aria-controls={"question-" + i}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {title}
                  <Plus size={19} />
                </button>
                <p id={"question-" + i} hidden={open !== i}>
                  {answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="nl-inner">
        <Brand />
        <span>
          <LockKeyhole size={14} /> Personal demo
        </span>
        <a href="#overview">
          Back to top <ArrowUp size={16} />
        </a>
      </footer>
    </>
  );
}
