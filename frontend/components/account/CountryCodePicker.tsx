"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getCountries, type Country } from "@/lib/geo";

/** Searchable phone-code picker. `value` is a dial code like "+91". */
export default function CountryCodePicker({ value, onChange, inline = false }: { value: string; onChange: (dial: string, country: Country) => void; inline?: boolean }) {
  const [list, setList] = useState<Country[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => { getCountries().then(setList); }, []);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const current = list.find((c) => c.dial === value);
  const needle = q.trim().toLowerCase().replace(/^\+/, "");
  const shown = (needle ? list.filter((c) => c.name.toLowerCase().includes(needle) || c.dial.replace("+", "").startsWith(needle) || c.code.toLowerCase() === needle) : list).slice(0, 60);
  return (
    <div ref={ref} className={inline ? "relative self-stretch" : "relative"}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={inline ? "flex h-full min-w-[5.75rem] items-center gap-1.5 rounded-l-xl border-r border-line bg-surface/60 px-3.5 text-base outline-none transition-colors hover:bg-surface focus-visible:bg-surface" : "flex h-full min-w-[5.5rem] items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none hover:border-gold focus-visible:border-gold"}>
        <span aria-hidden="true">{current?.flag}</span>{value}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="ml-auto"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-3 w-72 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-line bg-white p-2 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.25)]">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search country or code" aria-label="Search country or code" className="mb-2 w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold" />
          <ul id={id} role="listbox" className="max-h-60 overflow-y-auto">
            {shown.length === 0 && <li className="px-3 py-2 text-sm text-muted">No match</li>}
            {shown.map((c) => (
              <li key={c.code} role="option" aria-selected={c.dial === value}>
                <button type="button" onClick={() => { onChange(c.dial, c); setOpen(false); setQ(""); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface">
                  <span aria-hidden="true">{c.flag}</span><span className="flex-1">{c.name}</span><span className="text-muted">{c.dial}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
