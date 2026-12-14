"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, ListChecks, LogOut, Settings2, UserRound, KeyRound } from "lucide-react";
import { request, type Profile } from "./api";
import Research from "./research";
import Hero from "./hero";
import Tasks from "./tasks";

const tabs = [
  { name: "Research", icon: BookOpen },
  { name: "Tasks", icon: ListChecks },
  { name: "Account", icon: Settings2 },
];

export default function Dashboard({initial}: {initial: Profile}) {
  const [user, setUser] = useState(initial);
  const [tab, setTab] = useState("Research");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => window.location.reload(), Math.max(0, Date.parse(user.expires_at) - Date.now() + 1000));
    const changed = (event: StorageEvent) => {
      if (event.key === "nexus-session-event") window.location.reload();
    };
    window.addEventListener("storage", changed);
    return () => { window.clearTimeout(timer); window.removeEventListener("storage", changed); };
  }, [user]);

  async function logout() {
    try {
      await request("/auth/logout", "POST");
      localStorage.setItem("nexus-session-event", String(Date.now()));
      window.location.replace("/login");
    } catch (e) { setError((e as Error).message); }
  }

  return <>
    <nav className="tabs" aria-label="Workspace">
      {tabs.map(({name,icon: Icon}) => <button key={name} aria-pressed={name === tab} onClick={()=>setTab(name)}>
        <Icon size={16}/>{name}
      </button>)}
      <button className="ml-auto" onClick={logout} aria-label="Sign out"><LogOut size={16}/><span className="hidden sm:inline">Sign out</span></button>
    </nav>
    {error && <p role="alert" className="error">{error}</p>}
    <div hidden={tab !== "Research"}>
      <Hero label="Research & knowledge" title="Research Library" subtitle="Search a PDF for keywords and trace each passage to its page."/>
      <Research/>
      <footer className="my-7 text-sm muted">Your PDF stays on this computer. The app saves no documents or search history.</footer>
    </div>
    {tab === "Tasks" && <Tasks/>}
    {tab === "Account" && <Account user={user} update={setUser}/>}
  </>;
}

function Account({user, update}: {user: Profile; update: (user: Profile) => void}) {
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>, path: string, success: string) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await request<Profile>(path, path === "/profile" ? "PUT" : "POST", Object.fromEntries(new FormData(form)));
      update(result);
      if (path === "/auth/password") form.reset();
      setMessage(success);
    } catch(e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <>
    <Hero label="Account" title="Profile & security" subtitle={user.email}/>
    <div className="grid gap-5 md:grid-cols-2">
      <form className="panel form-panel" onSubmit={e=>save(e,"/profile","Profile saved.")}>
        <h2><UserRound/>Profile</h2>
        <label>Display name<input name="display_name" required maxLength={80} defaultValue={user.display_name}/></label>
        <label>Time zone<input name="timezone" required maxLength={64} defaultValue={user.timezone}/></label>
        <button disabled={busy} className="submit">Save profile</button>
      </form>
      <form className="panel form-panel" onSubmit={e=>save(e,"/auth/password","Password changed. Other sessions signed out.")}>
        <h2><KeyRound/>Change password</h2>
        <label>Current password<input name="current_password" required type="password" autoComplete="current-password"/></label>
        <label>New password<input name="new_password" required minLength={12} maxLength={128} type="password" autoComplete="new-password" placeholder="At least 12 characters"/></label>
        <button disabled={busy} className="submit">Update password</button>
      </form>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="mt-4 accent" role="status">{message}</p>
    <form className="my-6 flex flex-wrap items-center gap-4 text-sm" onSubmit={e=>save(e,"/auth/refresh","Session renewed within the eight-hour limit.")}>
      <span className="muted">Session ends at {new Date(user.expires_at).toLocaleTimeString("en-GB",{timeZone:user.timezone})} · {user.timezone}</span>
      <button disabled={busy} className="accent underline">Extend session</button>
    </form>
  </>;
}
