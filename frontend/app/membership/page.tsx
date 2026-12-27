"use client";

import { useState, useEffect } from "react";
import { request } from "../api";
import Link from "next/link";
import { plans } from "../plans";
import Brand from "../brand";

type Status = {
  member: boolean;
  checkout: boolean;
  active: boolean;
  trial_end: string | null;
  plan: string | null;
  paid_until: string | null;
  pending: boolean;
  renewing: boolean;
};
function date(value: string | null) {
  return value
    ? new Date(value).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })
    : "";
}
export default function Membership() {
  const [info, setInfo] = useState<Status>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    request<Status>("/billing")
      .then((s) => {
        if (live) setInfo(s);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, []);
  async function action(kind: string, plan?: string) {
    if (
      busy ||
      (kind === "cancel" &&
        !window.confirm(
          "Stop this subscription now? Paid access continues to the end of the current period.",
        ))
    )
      return;
    setBusy(true);
    setError("");
    try {
      if (kind === "logout") {
        await request("/auth/logout", "POST", {});
        location.replace("/login");
        return;
      }
      if (kind === "cancel") {
        await request("/billing/cancel", "POST", {});
        location.reload();
        return;
      }
      const result = await request<{ url: string }>("/billing/checkout", "POST", { plan });
      const destination = new URL(result.url);
      if (
        !["https://rzp.io", "https://razorpay.com"].includes(destination.origin) ||
        destination.username ||
        destination.password
      )
        throw Error("Unexpected checkout address.");
      location.assign(destination.href);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className="wrap my-14">
      <Brand />
      <h1>Membership</h1>
      {!info && !error && <p role="status">Checking your access…</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {info && (
        <div className="panel p-7 my-7">
          {!info.member ? (
            <p>Your existing account does not require a subscription.</p>
          ) : (
            <>
              <h2>
                {info.active
                  ? info.paid_until
                    ? "Paid access"
                    : "7-day free trial"
                  : "Your access period has ended"}
              </h2>
              <p className="muted my-3">
                {info.active ? "Available until " : "Ended on "}
                {date(info.paid_until || info.trial_end)}.
              </p>
              {!info.checkout && <p>Personal demo · Checkout is disabled. No payment is due.</p>}
              {info.checkout && info.active && !info.paid_until && (
                <p>No automatic charges. Choose a plan after your trial.</p>
              )}
              {info.checkout && info.renewing && <p>Recurring plan · {info.plan}</p>}
              {info.checkout && info.pending && (
                <p>Checkout pending. Refresh after payment to check confirmation.</p>
              )}
              {info.checkout && !info.active && !info.renewing && (
                <div className="grid gap-5 md:grid-cols-3 my-6">
                  {plans
                    .filter((p) => !info.pending || p.id === info.plan)
                    .map((p) => (
                      <section key={p.id}>
                        <h2>{p.name}</h2>
                        <p className="my-2">
                          ₹{info.paid_until ? p.amount : p.first} today. {p.renew}. Cancel renewal
                          at any time.
                        </p>
                        <button
                          className="primary"
                          disabled={busy}
                          onClick={() => action("checkout", p.id)}
                        >
                          Continue to Razorpay
                        </button>
                      </section>
                    ))}
                </div>
              )}
              {info.checkout && (info.renewing || info.pending) && (
                <button className="outline my-5" disabled={busy} onClick={() => action("cancel")}>
                  Cancel subscription
                </button>
              )}
            </>
          )}
        </div>
      )}
      <div className="flex gap-4 mt-6 items-center">
        {(info?.active || info?.member === false) && (
          <Link className="primary" href="/">
            Open workspace
          </Link>
        )}
        <button className="outline" disabled={busy} onClick={() => location.reload()}>
          Refresh
        </button>
        <button className="outline" disabled={busy} onClick={() => action("logout")}>
          Sign out
        </button>
      </div>
    </main>
  );
}
