"use client";
import { useState, type FormEvent } from "react";
import { KeyRound, UserRound } from "lucide-react";
import { request, type Profile } from "../api";
import Identities from "../identity";
export default function Account({ user, update }: { user: Profile; update: (user: Profile) => Promise<void> }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>, path: string, success: string) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await request<Profile>(
        path,
        path === "/profile" ? "PUT" : "POST",
        Object.fromEntries(new FormData(form)),
      );
      await update(result);
      if (path === "/auth/password") form.reset();
      setMessage(success);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2">
        <form className="panel form-panel" onSubmit={(e) => save(e, "/profile", "Profile saved.")}>
          <h2>
            <UserRound />
            Profile
          </h2>
          <label>
            Display name
            <input name="display_name" required maxLength={80} defaultValue={user.display_name} />
          </label>
          <label>
            Time zone
            <input name="timezone" required maxLength={64} defaultValue={user.timezone} />
          </label>
          <button disabled={busy} className="submit">
            Save profile
          </button>
        </form>
        <form
          className="panel form-panel"
          onSubmit={(e) => save(e, "/auth/password", "Password changed. Other sessions signed out.")}
        >
          <h2>
            <KeyRound />
            Change password
          </h2>
          <label>
            Current password
            <input name="current_password" required type="password" autoComplete="current-password" />
          </label>
          <label>
            New password
            <input
              name="new_password"
              required
              minLength={12}
              maxLength={128}
              type="password"
              autoComplete="new-password"
              placeholder="At least 12 characters"
            />
          </label>
          <button disabled={busy} className="submit">
            Update password
          </button>
        </form>
      </div>
      <Identities settings />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="mt-4 accent" role="status">
        {message}
      </p>
      <form
        className="my-6 flex flex-wrap items-center gap-4 text-sm"
        onSubmit={(e) => save(e, "/auth/refresh", "Session renewed within its original limit.")}
      >
        <span className="muted">
          Session ends at{" "}
          {new Date(user.expires_at).toLocaleString("en-GB", { timeZone: user.timezone })} ·{" "}
          {user.timezone}
        </span>
        <button disabled={busy} className="accent underline">
          {user.expires_at === user.absolute_expiry ? "Renew session" : "Extend session"}
        </button>
      </form>
    </>
  );
}
