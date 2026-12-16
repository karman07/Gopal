"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import DatePicker from "@/components/ui/DatePicker";
import { api } from "@/lib/client";
import { useAppSelector } from "@/store/hooks";

interface Appt {
  ref: string; name: string; phone: string; date: string; slot: string; mode: string; status: string; doctor?: string; concern?: string;
  meetingLink?: string; note?: string; coupon?: string; closed?: boolean;
  request?: { date: string; slot: string; status: "pending" | "approved" | "rejected"; reason?: string };
  timeline: { at: string; event: string; note?: string; by: string }[];
}

const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-gold";
const MODE: Record<string, string> = { phone: "Phone call", video: "Video call", clinic: "Clinic visit" };
const STATUS: Record<string, string> = { new: "Awaiting confirmation", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function Card({ a, onChange }: { a: Appt; onChange: (a: Appt) => void }) {
  const [mode, setMode] = useState<"" | "move">("");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<{ slot: string; available: boolean }[]>([]);
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const active = a.status === "new" || a.status === "confirmed";
  const tone = a.status === "cancelled" ? "bg-logo-red/10 text-logo-red" : a.status === "confirmed" ? "bg-green/10 text-green" : "bg-gold/15 text-gold";

  useEffect(() => {
    if (!date) return;
    let live = true;
    api<{ slot: string; available: boolean }[]>(`/appointments/slots?date=${date}`).then((r) => live && setSlots(r)).catch(() => live && setSlots([]));
    return () => { live = false; };
  }, [date]);

  async function act(path: "cancel" | "reschedule") {
    if (path === "cancel" && !confirm("Cancel this appointment?")) return;
    setBusy(true); setErr("");
    try {
      const r = await api<Appt>(`/appointments/track/${path}`, { body: { ref: a.ref, phone: a.phone, ...(path === "reschedule" ? { date, slot, reason: reason || undefined } : {}) } });
      onChange(r); setMode("");
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <article className="card space-y-4 p-5 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-serif text-2xl">{day(a.date)} · {a.slot}</p>
          <p className="text-sm text-muted">{MODE[a.mode] ?? "Consultation"}{a.doctor ? ` with ${a.doctor}` : ""}{a.concern ? ` · ${a.concern}` : ""}</p>
          <p className="mt-1 font-mono text-xs text-muted">{a.ref}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${tone}`}>{STATUS[a.status]}</span>
      </header>

      {a.meetingLink && active && (
        <a href={a.meetingLink} target="_blank" rel="noreferrer" className="btn-primary inline-flex">Join video consultation ↗</a>
      )}
      {a.mode === "video" && active && !a.meetingLink && <p className="rounded-xl bg-surface px-4 py-3 text-sm text-muted">Your meeting link will appear here (and in your email) once the clinic adds it.</p>}
      {a.note && <p className="border-l-2 border-gold pl-3 text-sm italic">{a.note}</p>}
      {a.request?.status === "pending" && <p className="rounded-xl bg-gold/10 px-4 py-3 text-sm">Reschedule requested for <b>{day(a.request.date)} · {a.request.slot}</b>. Waiting for the clinic to confirm.</p>}
      {a.request?.status === "rejected" && <p className="rounded-xl bg-surface px-4 py-3 text-sm">Your reschedule request couldn’t be accommodated, so the original time stands.</p>}
      {a.coupon && (
        <div className="rounded-xl border border-dashed border-gold p-4 text-center">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted">A gift for you</p>
          <p className="my-1 font-serif text-2xl tracking-widest text-green">{a.coupon}</p>
          <p className="text-xs text-muted">Use at checkout with the email you booked with.</p>
        </div>
      )}

      {active && (
        <div className="flex flex-wrap gap-2">
          {a.request?.status !== "pending" && <button type="button" className="btn-secondary" onClick={() => setMode(mode ? "" : "move")}>Ask to reschedule</button>}
          <button type="button" disabled={busy} className="text-xs text-logo-red underline underline-offset-4" onClick={() => act("cancel")}>Cancel appointment</button>
        </div>
      )}
      {mode === "move" && (
        <div className="space-y-3 rounded-xl bg-surface p-4">
          <DatePicker className={field} ariaLabel="New date" min={iso(new Date())} disableDay={(d) => d.getDay() === 0} value={date} onChange={(v) => { setDate(v); setSlot(""); }} placeholder="Choose a new date (closed on Sundays)" />
          {date && (
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => <button type="button" key={s.slot} disabled={!s.available} onClick={() => setSlot(s.slot)} aria-pressed={slot === s.slot} className={`rounded-full border px-3 py-1.5 text-xs ${slot === s.slot ? "border-green bg-green text-cream" : "border-line bg-white"} disabled:opacity-40`}>{s.slot}</button>)}
            </div>
          )}
          <textarea className={field} rows={2} placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="button" disabled={busy || !date || !slot} className="btn-primary" onClick={() => act("reschedule")}>{busy ? "Sending…" : "Send request"}</button>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-logo-red">{err}</p>}

      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.18em] text-gold">History</summary>
        <ol className="mt-3 space-y-1.5 border-l border-line pl-4">
          {[...a.timeline].reverse().map((t, i) => <li key={i}><b>{t.event}</b> <span className="text-xs text-muted">· {new Date(t.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>{t.note && <span className="block break-all text-xs text-muted">{t.note}</span>}</li>)}
        </ol>
      </details>
    </article>
  );
}

export default function MyAppointments() {
  const sp = useSearchParams();
  const token = useAppSelector((s) => s.auth.token);
  const [list, setList] = useState<Appt[] | null>(null);
  const [f, setF] = useState({ ref: sp.get("ref") ?? "", phone: "" });
  const [looked, setLooked] = useState<Appt[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const loadMine = useCallback(() => {
    if (!token) { setList([]); return; }
    api<Appt[]>("/appointments/mine", { token }).then(setList).catch(() => setList([]));
  }, [token]);
  useEffect(() => { loadMine(); }, [loadMine]);

  // arriving right after booking: open that appointment automatically
  const justBooked = sp.get("booked") === "1";
  useEffect(() => {
    const ref = sp.get("ref");
    if (!ref) return;
    try {
      const last = JSON.parse(sessionStorage.getItem("gopal.lastAppt") ?? "null");
      if (last?.ref === ref && last.phone) {
        api<Appt>(`/appointments/track?ref=${encodeURIComponent(ref)}&phone=${encodeURIComponent(last.phone)}`).then((r) => setLooked((x) => [r, ...x.filter((y) => y.ref !== r.ref)])).catch(() => undefined);
      }
    } catch { /* ignore */ }
  }, [sp]);

  async function lookup(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await api<Appt>(`/appointments/track?ref=${encodeURIComponent(f.ref)}&phone=${encodeURIComponent(f.phone)}`);
      setLooked((x) => [r, ...x.filter((y) => y.ref !== r.ref)]);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  const upd = (a: Appt) => { setList((l) => l && l.map((x) => (x.ref === a.ref ? a : x))); setLooked((l) => l.map((x) => (x.ref === a.ref ? a : x))); };
  const mineRefs = new Set((list ?? []).map((a) => a.ref));

  return (
    <div className="space-y-6">
      {justBooked && <p role="status" className="rounded-2xl border border-green/30 bg-green/10 px-5 py-4 text-sm text-green">Your request has been received. We have emailed you the details, and every update from our team (confirmation, meeting link, time changes) will appear on this page.</p>}
      {list === null && token && <div className="h-40 animate-pulse rounded-2xl bg-surface" />}
      {[...(list ?? [])].sort((a, b) => Number(b.ref === sp.get("ref")) - Number(a.ref === sp.get("ref"))).map((a) => <Card key={a.ref} a={a} onChange={upd} />)}
      {looked.filter((a) => !mineRefs.has(a.ref)).map((a) => <Card key={a.ref} a={a} onChange={upd} />)}

      <form onSubmit={lookup} className="card space-y-3 p-5 md:p-6">
        <h2 className="font-serif text-xl">Find a booking</h2>
        <p className="text-sm text-muted">Enter the reference from your confirmation email and the phone number you booked with.</p>
        <input className={field} placeholder="Reference (APT-…)" value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} required />
        <input className={field} type="tel" placeholder="Phone number" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required />
        {err && <p role="alert" className="text-sm text-logo-red">{err}</p>}
        <button disabled={busy} className="btn-primary">{busy ? "Searching…" : "Find booking"}</button>
      </form>
      <p className="text-center text-sm"><Link href="/consultation" className="text-gold underline underline-offset-4">Book a new consultation</Link></p>
    </div>
  );
}
