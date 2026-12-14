"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, ChevronRight, CircleDashed, PlugZap, Plus, type LucideIcon } from "lucide-react";
import { type Edit, type Tab, useCenter } from "./data";

export function Title({
  name,
  description,
  add,
  label,
}: {
  name: string;
  description: string;
  add?: Edit;
  label?: string;
}) {
  const { edit } = useCenter();
  return (
    <div className="title-line">
      <div>
        <h1>{name}</h1>
        <p>{description}</p>
      </div>
      {add && (
        <button className="primary" onClick={() => edit(add)}>
          <Plus />
          {label}
        </button>
      )}
    </div>
  );
}
export function Panel({
  title,
  icon: Icon,
  children,
  action,
  wide = false,
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className={"box" + (wide ? " wide" : "")}>
      <div className="box-title">
        <h2>
          {Icon && <Icon />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function More({ tab, text = "View all" }: { tab: Tab; text?: string }) {
  const { go } = useCenter();
  return (
    <button className="more" onClick={() => go(tab)}>
      {text}
      <ChevronRight size={14} />
    </button>
  );
}
export function Empty({
  children,
  icon: Icon = CircleDashed,
}: {
  children: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="empty">
      <Icon size={21} />
      <span>{children}</span>
    </div>
  );
}
export function Offline({ children }: { children: ReactNode }) {
  return (
    <div className="offline">
      <PlugZap size={16} />
      <span>{children}</span>
    </div>
  );
}
export function LinkOut({ url, children }: { url: string; children: ReactNode }) {
  return /^https?:\/\//i.test(url) ? (
    <a className="more" href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  ) : null;
}
export function Filter({
  name,
  value,
  options,
  change,
}: {
  name: string;
  value: string;
  options: readonly string[];
  change: (v: string) => void;
}) {
  return (
    <select aria-label={name} value={value} onChange={(e) => change(e.target.value)}>
      <option value="">{name}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
export function Search({ placeholder }: { placeholder: string }) {
  const { search, setSearch } = useCenter();
  return (
    <input
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="track">
      <div style={{ width: Math.min(100, value) + "%" }} />
    </div>
  );
}
export function Status({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>;
}
