"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()); };
const parse = (v?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v ?? ""); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
const pretty = (v: string) => { const p = parse(v); return p ? new Date(p.y, p.m, p.d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : ""; };

interface Props {
  value: string;
  onChange: (v: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  className?: string;
  required?: boolean;
  clearable?: boolean;
  /** Return true for days that cannot be chosen, such as Sundays. */
  disableDay?: (d: Date) => boolean;
}

type View = "days" | "months" | "years";

/** Calendar popover that replaces the browser's native date input. */
export default function DatePicker({ value, onChange, min, max, placeholder = "Select a date", ariaLabel, id, className = "", required, clearable = true, disableDay }: Props) {
  const uid = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("days");
  const sel = parse(value);
  const start = sel ?? parse(max && max < todayIso() ? max : min && min > todayIso() ? min : todayIso())!;
  const [cursor, setCursor] = useState({ y: start.y, m: start.m });
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const [yearBase, setYearBase] = useState(start.y - (start.y % 12));

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const h = 392, w = 320;
    const up = r.bottom + h + 12 > window.innerHeight && r.top > h + 12;
    setPos({ top: up ? r.top - 8 : r.bottom + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), up });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { const t = e.target as Node; if (!pop.current?.contains(t) && !btn.current?.contains(t)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const scroll = (e: Event) => { if (!pop.current?.contains(e.target as Node)) place(); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", scroll, true);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); window.removeEventListener("resize", place); window.removeEventListener("scroll", scroll, true); };
  }, [open, place]);

  function toggle() {
    if (!open) { const s = parse(value) ?? start; setCursor({ y: s.y, m: s.m }); setYearBase(s.y - (s.y % 12)); setView("days"); }
    setOpen((o) => !o);
  }

  const blocked = (y: number, m: number, d: number) => {
    const s = iso(y, m, d);
    return (!!min && s < min) || (!!max && s > max) || (!!disableDay && disableDay(new Date(y, m, d)));
  };
  const monthBlocked = (y: number, m: number) => (!!min && iso(y, m, new Date(y, m + 1, 0).getDate()) < min) || (!!max && iso(y, m, 1) > max);
  const yearBlocked = (y: number) => (!!min && `${y}-12-31` < min) || (!!max && `${y}-01-01` > max);
  const step = (n: number) => setCursor(({ y, m }) => { const t = new Date(y, m + n, 1); return { y: t.getFullYear(), m: t.getMonth() }; });

  const first = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7; // Monday first
  const total = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const today = todayIso();
  const prevBlocked = !!min && iso(cursor.y, cursor.m, 1) <= min;
  const nextBlocked = !!max && iso(cursor.y, cursor.m, total) >= max;

  const nav = "grid size-8 place-items-center rounded-full text-green transition-colors hover:bg-surface disabled:opacity-30 disabled:hover:bg-transparent";

  const panel = open && pos && (
    <div ref={pop} role="dialog" aria-label={ariaLabel ?? "Choose a date"} id={`${uid}-pop`}
      style={{ position: "fixed", left: pos.left, top: pos.top, transform: pos.up ? "translateY(-100%)" : undefined, zIndex: 1000 }}
      className="w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between bg-green px-3 py-3 text-cream">
        <button type="button" aria-label="Previous" className={`${nav} !text-cream hover:!bg-white/10`} disabled={view === "days" ? prevBlocked : false} onClick={() => (view === "days" ? step(-1) : view === "months" ? setCursor((c) => ({ ...c, y: c.y - 1 })) : setYearBase((b) => b - 12))}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 2 4 7l5 5" /></svg>
        </button>
        <div className="flex items-center gap-1 font-serif text-lg">
          {view === "years" ? <span>{yearBase} – {yearBase + 11}</span> : (
            <>
              <button type="button" className="rounded-md px-2 py-0.5 hover:bg-white/10" onClick={() => setView(view === "months" ? "days" : "months")}>{MONTHS[cursor.m]}</button>
              <button type="button" className="rounded-md px-2 py-0.5 hover:bg-white/10" onClick={() => { setYearBase(cursor.y - (cursor.y % 12)); setView("years"); }}>{cursor.y}</button>
            </>
          )}
        </div>
        <button type="button" aria-label="Next" className={`${nav} !text-cream hover:!bg-white/10`} disabled={view === "days" ? nextBlocked : false} onClick={() => (view === "days" ? step(1) : view === "months" ? setCursor((c) => ({ ...c, y: c.y + 1 })) : setYearBase((b) => b + 12))}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 2 5 5-5 5" /></svg>
        </button>
      </div>

      <div className="p-3">
        {view === "days" && (
          <>
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-muted">{DAYS.map((d) => <span key={d} className="py-1">{d}</span>)}</div>
            <div className="grid grid-cols-7 gap-y-0.5" role="grid">
              {cells.map((d, i) => {
                if (d === null) return <span key={`e${i}`} />;
                const s = iso(cursor.y, cursor.m, d);
                const off = blocked(cursor.y, cursor.m, d);
                const on = s === value;
                const isToday = s === today;
                return (
                  <button key={s} type="button" disabled={off} aria-pressed={on} aria-label={pretty(s)} onClick={() => { onChange(s); setOpen(false); btn.current?.focus(); }}
                    className={`mx-auto grid size-9 place-items-center rounded-full text-sm transition-colors ${on ? "bg-green font-semibold text-cream" : isToday ? "border border-gold font-semibold text-green hover:bg-surface" : "text-green hover:bg-surface"} ${off ? "cursor-not-allowed text-muted/40 line-through hover:!bg-transparent" : ""}`}>{d}</button>
                );
              })}
            </div>
          </>
        )}
        {view === "months" && (
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((m, i) => (
              <button key={m} type="button" disabled={monthBlocked(cursor.y, i)} onClick={() => { setCursor((c) => ({ ...c, m: i })); setView("days"); }}
                className={`rounded-xl py-3 text-sm transition-colors ${i === cursor.m ? "bg-green text-cream" : "hover:bg-surface"} disabled:opacity-30 disabled:hover:bg-transparent`}>{m.slice(0, 3)}</button>
            ))}
          </div>
        )}
        {view === "years" && (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 12 }, (_, i) => yearBase + i).map((y) => (
              <button key={y} type="button" disabled={yearBlocked(y)} onClick={() => { setCursor((c) => ({ ...c, y })); setView("months"); }}
                className={`rounded-xl py-3 text-sm transition-colors ${y === cursor.y ? "bg-green text-cream" : "hover:bg-surface"} disabled:opacity-30 disabled:hover:bg-transparent`}>{y}</button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-xs">
        <button type="button" disabled={blocked(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))} className="font-semibold uppercase tracking-[0.15em] text-gold disabled:opacity-40" onClick={() => { onChange(today); setOpen(false); }}>Today</button>
        {clearable && !required && value && <button type="button" className="uppercase tracking-[0.15em] text-muted hover:text-logo-red" onClick={() => { onChange(""); setOpen(false); }}>Clear</button>}
      </div>
    </div>
  );

  return (
    <>
      <button ref={btn} id={id} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${uid}-pop` : undefined} aria-label={ariaLabel} onClick={toggle}
        className={`flex w-full items-center justify-between gap-3 text-left ${className}`}>
        <span className={value ? "" : "text-muted"}>{value ? pretty(value) : placeholder}</span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0 text-gold"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
      </button>
      {required && <input tabIndex={-1} aria-hidden="true" required value={value} onChange={() => undefined} className="pointer-events-none absolute h-0 w-0 opacity-0" />}
      {typeof document !== "undefined" && panel ? createPortal(panel, document.body) : null}
    </>
  );
}
