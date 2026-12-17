"use client";

import { useEffect, type ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

export function PageHeader({ title, description, children }: { title: string; label?: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-[2rem] leading-tight text-green">{title}</h1>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** Small icon-only action (edit / delete / view), with tooltip + accessible name. */
export function IconButton({ icon, label, onClick, tone = "default", href }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; onClick?: () => void; tone?: "default" | "danger"; href?: string }) {
  const c = `grid size-9 place-items-center rounded-lg border border-transparent transition-colors ${tone === "danger" ? "text-logo-red hover:border-logo-red/30 hover:bg-logo-red/10" : "text-muted hover:border-line hover:bg-white hover:text-green"}`;
  return href
    ? <a href={href} aria-label={label} title={label} className={c}><Icon name={icon} size={17} /></a>
    : <button type="button" aria-label={label} title={label} onClick={onClick} className={c}><Icon name={icon} size={17} /></button>;
}

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center p-3" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-green-deep/50" onClick={onClose} />
      <div className={`relative max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-line bg-cream p-6 ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="mb-5 flex items-center justify-between"><h2 className="text-2xl">{title}</h2><button aria-label="Close" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-surface-2"><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

/** Icon for each status word, so a badge can be read at a glance. */
const BADGE_ICON: Record<string, IconName> = {
  paid: "checkCircle", unpaid: "wallet", placed: "orders", "pending payment": "clock", pending: "clock", packed: "products", shipped: "truck", delivered: "home",
  cancelled: "xCircle", refunded: "undo", new: "sparkles", confirmed: "checkCircle", completed: "checkCircle", approved: "checkCircle", replied: "checkCircle", verified: "checkCircle",
  active: "checkCircle", live: "eye", visible: "eye", hidden: "eyeOff", draft: "pencil", off: "power", low: "alert", "not verified": "alert", archived: "archive", closed: "archive",
};

export function Badge({ children, tone = "green", icon }: { children: ReactNode; tone?: "green" | "gold" | "red" | "muted"; icon?: IconName | null }) {
  const t = { green: "bg-green/10 text-green", gold: "bg-gold/20 text-[#7a5f22]", red: "bg-logo-red/10 text-logo-red", muted: "bg-surface-2 text-muted" }[tone];
  const key = typeof children === "string" ? children.replace(/_/g, " ").trim().toLowerCase() : "";
  const name = icon === null ? null : icon ?? BADGE_ICON[key] ?? "dot";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-1 pl-2 pr-3 text-[10px] font-semibold uppercase tracking-[0.12em] ${t}`}>
      {name && <Icon name={name} size={13} strokeWidth={2} aria-hidden />}
      {children}
    </span>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[40rem]">
        <thead><tr className="border-b border-line">{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="p-8 text-center text-sm text-muted">Nothing here yet.</p>}
    </div>
  );
}

export function Notice({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "red" | "green" }) {
  const c = { muted: "text-muted", red: "text-logo-red", green: "text-green-hover" }[tone];
  return <p role={tone === "red" ? "alert" : "status"} className={`text-sm ${c}`}>{children}</p>;
}
