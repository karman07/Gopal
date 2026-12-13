"use client";

import { useEffect, useRef, useState } from "react";
import { currentPosition, reverseGeocode, searchPlaces, type Place } from "@/lib/geo";

/** Type an address / area / pincode, pick a result and the form fields are filled for you. */
export default function PlaceSearch({ onPick, locate = true }: { onPick: (p: Place) => void; locate?: boolean }) {
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (q.trim().length < 3) { setRes([]); setState("idle"); return; }
    setState("loading");
    const ac = new AbortController();
    const t = setTimeout(async () => {
      try { setRes(await searchPlaces(q.trim(), ac.signal)); setState("done"); setOpen(true); } catch (e) { if ((e as Error).name !== "AbortError") setState("done"); }
    }, 500); // Nominatim allows ~1 request/second
    return () => { clearTimeout(t); ac.abort(); };
  }, [q]);
  useEffect(() => {
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, []);
  return (
    <div ref={ref} className="relative">
      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-muted" htmlFor="place-search">Search your location</label>
      <input id="place-search" value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => res.length && setOpen(true)} placeholder="Area, street, landmark or pincode" autoComplete="off" role="combobox" aria-expanded={open} aria-controls="place-list" className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-gold" />
      {open && state !== "idle" && (
        <ul id="place-list" role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.25)]">
          {state === "loading" && <li className="px-3 py-2 text-sm text-muted">Searching…</li>}
          {state === "done" && res.length === 0 && <li className="px-3 py-2 text-sm text-muted">No places found. Fill the fields below by hand.</li>}
          {res.map((p, i) => (
            <li key={i} role="option" aria-selected="false">
              <button type="button" onClick={() => { onPick(p); setQ(""); setOpen(false); setRes([]); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-light hover:bg-surface">{p.label}</button>
            </li>
          ))}
        </ul>
      )}
      {locate && (
        <button type="button" disabled={locating} className="mt-2 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-green transition-colors hover:border-gold disabled:opacity-60"
          onClick={async () => {
            setLocating(true); setLocErr("");
            try {
              const { lat, lon } = await currentPosition();
              const p = await reverseGeocode(lat, lon);
              if (!p) throw new Error("Could not find an address for your location. Please search instead.");
              onPick(p); setOpen(false);
            } catch (e) { setLocErr((e as Error).message); } finally { setLocating(false); }
          }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="7.5" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></svg>
          {locating ? "Finding you…" : "Use my current location"}
        </button>
      )}
      {locErr && <p role="alert" className="mt-1.5 text-xs text-logo-red">{locErr}</p>}
      <p className="mt-1.5 text-[10px] text-muted">Search by OpenStreetMap. Your location is only used when you press the button, and is not stored by us.</p>
    </div>
  );
}
