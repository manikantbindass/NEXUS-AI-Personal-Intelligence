"use client";

import { useEffect, useState } from "react";
import { CheckCheck, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import Hero from "./hero";
import { request } from "./api";

type Task = { id: string; title: string; completed: boolean };
type Approval = {
  id: string; status: string; expires_at: string;
  snapshot: {id: string; title: string}[];
};

async function pages<T>(path: string) {
  const rows: T[] = [];
  for (;;) {
    const batch = await request<T[]>(path + "?offset=" + rows.length);
    rows.push(...batch);
    if (batch.length < 50) return rows;
  }
}

async function load() {
  const [tasks, reviews] = await Promise.all([pages<Task>("/tasks"), pages<Approval>("/approvals")]);
  return {tasks, reviews};
}

export default function Tasks() {
  const [data, setData] = useState<{tasks: Task[]; reviews: Approval[]}>();
  const [title, setTitle] = useState("");
  const [edit, setEdit] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    load().then(setData).catch(e => setError(e.message));
  }, []);

  async function change(path: string, method = "POST", body?: object, toggle?: Task) {
    if (busy) return;
    setBusy(true);
    setError("");
    if (toggle && data) {
      setData({...data,tasks:data.tasks.map(t=>t.id === toggle.id ? {...t,completed:!t.completed} : t)});
    }
    try {
      await request(path, method, body);
      if (!toggle) {
        setEdit("");
        setTitle("");
      }
      setData(await load());
    } catch(e) {
      if (toggle) setData(data);
      setError((e as Error).message);
      await load().then(setData).catch(() => {});
    } finally { setBusy(false); }
  }

  const pending = data?.reviews.filter(r=>r.status === "pending") || [];
  return <>
    <Hero label="Personal workspace" title="Tasks & approvals" subtitle="Keep track of your work and review completed tasks before clearing them."/>
    {error && <p className="error mb-4" role="alert">{error} <button className="underline" onClick={()=>window.location.reload()}>Reload</button></p>}
    {!data && !error && <p role="status">Loading tasks…</p>}
    {data && <div className="grid lg:grid-cols-[3fr_2fr] gap-5 pb-10">
      <section className="panel form-panel">
        <h2><ListChecks/> My tasks</h2>
        <form className="flex gap-2 my-5" onSubmit={e=>{
          e.preventDefault();
          void change(edit ? "/tasks/"+edit : "/tasks", edit ? "PATCH" : "POST", {title});
        }}>
          <input aria-label="Task title" placeholder="Add a task" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={180}/>
          <button className="primary" disabled={busy || !title.trim()}>{edit ? "Save" : <><Plus size={16}/>Add</>}</button>
          {edit && <button type="button" onClick={()=>{setEdit("");setTitle("");}}>Cancel</button>}
        </form>
        {!data.tasks.length && <p className="muted">No tasks yet. Add one above to get started.</p>}
        {data.tasks.map(t=><div key={t.id} className="task">
          <label className={t.completed ? "line-through muted" : ""}>
            <input type="checkbox" checked={t.completed} disabled={busy} onChange={()=>change("/tasks/"+t.id,"PATCH",{completed:!t.completed},t)}/>
            {t.title}
          </label>
          <button aria-label={"Edit "+t.title} disabled={busy} onClick={()=>{setTitle(t.title);setEdit(t.id);}}><Pencil size={16}/></button>
          <button aria-label={"Delete "+t.title} disabled={busy} onClick={()=>{
            if(window.confirm("Delete this task? "+t.title)) void change("/tasks/"+t.id,"DELETE");
          }}><Trash2 size={16}/></button>
        </div>)}
        {data.tasks.some(t=>t.completed) && !pending.length && <button className="mt-5 accent underline" disabled={busy}
          onClick={()=>change("/approvals","POST",{action:"tasks.clear_completed"})}>Review completed tasks</button>}
      </section>
      <section className="panel form-panel">
        <h2><CheckCheck/> Approval center</h2>
        {!pending.length && <p className="mt-5 muted">No pending requests.</p>}
        {pending.map(r=><article key={r.id} className="my-5">
          <h3 className="font-semibold">Delete these completed tasks?</h3>
          <p className="text-sm muted mt-2">Requested by you · Local tasks · Permanent deletion</p>
          <ul className="my-4 list-disc pl-6 wrap-anywhere">{r.snapshot.map(t=><li key={t.id}>{t.title}</li>)}</ul>
          <p className="text-sm muted">Expires at {new Date(r.expires_at).toLocaleTimeString()}</p>
          <div className="flex gap-4 mt-3">
            <button className="primary" disabled={busy} onClick={()=>change("/approvals/"+r.id+"/decision","POST",{decision:"approve"})}>Approve deletion</button>
            <button disabled={busy} onClick={()=>change("/approvals/"+r.id+"/decision","POST",{decision:"reject"})}>Reject</button>
          </div>
        </article>)}
        {data.reviews.filter(r=>r.status!=="pending").slice(0,5).map(r=>
          <p key={r.id} className="text-sm muted mt-4">Clear completed tasks ({r.snapshot.length}) · {r.status}</p>)}
      </section>
    </div>}
  </>;
}
