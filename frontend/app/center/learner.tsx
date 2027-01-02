"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, GraduationCap, Smartphone } from "lucide-react";
import { request } from "../api";
import { dayOffset, pretty, useCenter } from "./data";
import { prefix } from "./exams/plan";
import "./learner.css";

type Billing = {
  member: boolean;
  active: boolean;
  payments?: number;
  trial_end: string | null;
  paid_until: string | null;
  plan: string | null;
  pending: boolean;
  renewing: boolean;
  checkout: boolean;
};

function Membership() {
  const { user } = useCenter();
  const [bill, set] = useState<Billing & { paid: boolean }>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    request<Billing>("/billing")
      .then((b) => {
        if (live) set({ ...b, paid: !!b.paid_until && Date.parse(b.paid_until) > Date.now() });
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, []);
  if (!bill) return <p role="status">{failed ? "Membership details unavailable." : "Loading membership…"}</p>;
  const { paid } = bill;
  const expires = paid ? bill.paid_until : bill.member ? bill.trial_end : user.access_expires_at;
  const plan = !bill.member
    ? user.role === "viewer"
      ? "Read-only access"
      : "Free account"
    : !bill.active
      ? "Access expired"
      : paid
        ? "Premium · " + (bill.plan ?? "paid")
        : "7-day free trial";
  return (
    <div className="lp-membership">
      <span>Membership</span>
      <strong>{plan}</strong>
      {expires && (
        <span>
          {paid && bill.renewing ? "Next renewal" : "Access ends"} ·{" "}
          {new Date(expires).toLocaleDateString("en-GB", { timeZone: user.timezone, dateStyle: "medium" })}
        </span>
      )}
      <span>Confirmed premium payments · {bill.payments ?? "Unavailable"}</span>
      {bill.pending && <span>Payment pending</span>}
      <a href="/membership">
        Membership details <ArrowUpRight size={15} />
      </a>
    </div>
  );
}

function Contact() {
  const { user } = useCenter();
  const [value, set] = useState("");
  const [loaded, ready] = useState(false);
  const [busy, saving] = useState(false);
  const [message, report] = useState("");
  useEffect(() => {
    let live = true;
    request<{ phone: string }>("/profile/contact")
      .then((v) => {
        if (live) {
          set(v.phone);
          ready(true);
        }
      })
      .catch(() => {
        if (live) report("Contact details unavailable. Reopen Settings to retry.");
      });
    return () => {
      live = false;
    };
  }, []);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!loaded || busy) return;
    saving(true);
    report("");
    try {
      const result = await request<{ phone: string }>("/profile/contact", "PUT", { phone: value.trim() });
      set(result.phone);
      report(result.phone ? "Contact saved." : "Contact removed.");
    } catch {
      report("Could not save your contact number. Check the country code and try again.");
    } finally {
      saving(false);
    }
  }
  return (
    <form className="box lp-contact" onSubmit={save}>
      <h2>
        <Smartphone size={18} /> Contact details
      </h2>
      <label>
        Contact number
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+ country code and number"
          maxLength={16}
          pattern="[+][1-9][0-9]{6,14}"
          value={value}
          onChange={(e) => {
            set(e.target.value);
            report("");
          }}
          disabled={!loaded || busy || user.role !== "owner"}
        />
      </label>
      <small>
        Include + and the country code, with no spaces. Clear and save to remove. This private number is
        separate from Telegram sign-in.
      </small>
      {user.role === "owner" && (
        <button className="outline" disabled={!loaded || busy}>
          Save contact
        </button>
      )}
      <p role="status">{message}</p>
    </form>
  );
}

export default function Learner() {
  const { data, user, go } = useCenter();
  const [week, shift] = useState(0);
  const last = dayOffset(data.today, week * 7);
  const days = Array.from({ length: 7 }, (_, i) => dayOffset(last, i - 6));
  const completed = data.study.filter((s) => s.completed && s.day >= days[0] && s.day <= last);
  const totals = days.map((day) => completed.filter((s) => s.day === day).reduce((n, s) => n + s.minutes, 0));
  const max = Math.max(1, ...totals);
  const questions = completed.reduce((n, s) => n + s.questions, 0);
  const correct = completed.reduce((n, s) => n + s.correct, 0);
  const names = Array.from(
    new Set(data.study.filter((s) => s.subject.startsWith(prefix)).map((s) => s.subject)),
  );
  return (
    <section aria-label="Learning profile" className="lp">
      <div className="lp-banner">
        <div>
          <span>
            <GraduationCap size={19} /> Learning profile
          </span>
          <h2>{user.display_name}</h2>
          <p>{user.email}</p>
          <p>{user.timezone}</p>
          <button onClick={() => go("exams")}>
            Manage courses <ArrowUpRight size={15} />
          </button>
        </div>
        <Membership />
      </div>
      <div className="lp-grid">
        <div className="box lp-chart">
          <div className="lp-line">
            <h2>Daily study activity</h2>
            <div className="lp-line">
              <button aria-label="Previous week" className="outline" onClick={() => shift(week - 1)}>
                <ChevronLeft size={16} />
              </button>
              <span>
                {pretty(days[0])} – {pretty(last, { day: "numeric", month: "short", year: "numeric" })}
              </span>
              <button
                className="outline"
                aria-label="Next week"
                disabled={week === 0}
                onClick={() => shift(week + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="lp-stats">
            <span>
              <b>{totals.reduce((a, b) => a + b, 0)}</b> Minutes
            </span>
            <span>
              <b>{completed.length}</b> Sessions
            </span>
            <span>
              <b>{questions ? Math.round((correct * 100) / questions) + "%" : "—"}</b> Accuracy
            </span>
          </div>
          <ol aria-label="Completed study minutes by day">
            {days.map((d, i) => (
              <li key={d} aria-label={pretty(d) + " · " + totals[i] + " minutes"}>
                <span>{totals[i]}</span>
                <div style={{ height: Math.round((83 * totals[i]) / max) + 3 }} />
                <time dateTime={d}>{pretty(d, { weekday: "short" })}</time>
              </li>
            ))}
          </ol>
          <small>
            {completed.length
              ? "Completed sessions by study date · " + questions + " questions recorded."
              : "No completed sessions this week. Mark a session complete to see your progress."}
          </small>
        </div>
        <Contact />
      </div>
      {names.length > 0 && (
        <div className="box lp-progress">
          <div className="lp-line">
            <h2>Course progress</h2>
            <button className="more" onClick={() => go("exams")}>
              Change course or curriculum <ArrowUpRight size={16} />
            </button>
          </div>
          {names.map((name) => {
            const all = data.study.filter((s) => s.subject === name);
            const done = all.filter((s) => s.completed).length;
            return (
              <div key={name}>
                <div className="lp-line">
                  <span>{name.slice(prefix.length)}</span>
                  <small>
                    {done} / {all.length} sessions
                  </small>
                </div>
                <progress aria-label={name} value={done} max={all.length} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
