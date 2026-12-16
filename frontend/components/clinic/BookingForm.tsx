"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { track } from "@/lib/track";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Doctor } from "@/lib/types";
import { useAppSelector } from "@/store/hooks";

const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-gold";
const MODES: [string, string][] = [["phone", "Phone call"], ["video", "Video call"], ["clinic", "Visit clinic"]];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Appointment booking: pick a day and a free slot, then share details. */
export default function BookingForm({ doctors }: { doctors: Doctor[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user) as { name?: string; email?: string; phone?: string } | null;
  const token = useAppSelector((s) => s.auth.token);
  const days = useMemo(() => {
    const out: Date[] = [];
    for (let i = 0; out.length < 14; i++) { const d = new Date(); d.setDate(d.getDate() + i); if (d.getDay() !== 0) out.push(d); }
    return out;
  }, []);
  const [date, setDate] = useState(iso(days[0]));
  const [slots, setSlots] = useState<{ slot: string; available: boolean }[] | null>(null);
  const [slot, setSlot] = useState("");
  const [f, setF] = useState({ name: "", email: "", phone: "", age: "", gender: "", mode: "phone", doctor: "", concern: sp.get("concern") ?? "", notes: "" });
  const [state, setState] = useState<"idle" | "busy">("idle");
  const [done, setDone] = useState<{ ref: string; date: string; slot: string } | null>(null);
  const [err, setErr] = useState("");
  const top = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => { setF((s) => ({ ...s, name: s.name || user?.name || "", email: s.email || user?.email || "", phone: s.phone || user?.phone || "" })); }, [user]);
  useEffect(() => {
    let live = true;
    setSlots(null); setSlot("");
    api<{ slot: string; available: boolean }[]>(`/appointments/slots?date=${date}`).then((r) => live && setSlots(r)).catch(() => live && setSlots([]));
    return () => { live = false; };
  }, [date]);

  // The form is replaced by a shorter card on success, which would leave the page scrolled to the bottom.
  // Bring the top of the booking area back into view instead.
  useEffect(() => {
    if (first.current) { first.current = false; return; } // not on page load
    const el = top.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, [done]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) { setErr("Please choose a time slot."); return; }
    setState("busy"); setErr("");
    try {
      const r = await api<{ ref: string; date: string; slot: string }>("/appointments", {
        token,
        body: { name: f.name, email: f.email, phone: f.phone, age: f.age ? Number(f.age) : undefined, gender: f.gender || undefined, mode: f.mode, doctor: f.doctor || undefined, concern: f.concern || undefined, notes: f.notes || undefined, date, slot },
      });
      setDone(r);
      track({ type: "event", name: "appointment_booked" });
      // take the patient straight to their appointment page, where all updates appear
      try { sessionStorage.setItem("gopal.lastAppt", JSON.stringify({ ref: r.ref, phone: f.phone })); } catch { /* private mode */ }
      router.push(`/appointments?ref=${encodeURIComponent(r.ref)}&booked=1`);
    } catch (x) { setErr((x as Error).message); }
    finally { setState("idle"); }
  }

  if (done) {
    return (
      <div ref={top as React.RefObject<HTMLDivElement>} className="card scroll-mt-28 p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-green text-2xl text-cream">✓</span>
        <p className="mt-4 font-serif text-3xl">Request received</p>
        <p className="mt-2 text-sm text-muted">We have emailed you the details. Our team will confirm your appointment shortly.</p>
        <p className="mt-5 text-xs uppercase tracking-[0.2em] text-muted">Your reference</p>
        <p className="font-serif text-3xl tracking-wide text-green">{done.ref}</p>
        <p className="mt-2 text-sm">{new Date(`${done.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · {done.slot}</p>
        <Link href={`/appointments?ref=${done.ref}`} className="btn-primary mt-6 mr-3 inline-flex">Track appointment</Link>
        <button type="button" className="btn-secondary mt-6" onClick={() => { setDone(null); setSlot(""); setF((s) => ({ ...s, notes: "", concern: "" })); }}>Book another</button>
      </div>
    );
  }

  return (
    <form ref={top as React.RefObject<HTMLFormElement>} onSubmit={submit} className="card scroll-mt-28 space-y-7 p-6 md:p-8" noValidate>
      <div>
        <h2 className="font-serif text-2xl">1 · Pick a day</h2>
        <div className="-mx-2 mt-3 flex gap-2 overflow-x-auto px-2 pb-2">
          {days.map((d) => {
            const v = iso(d), on = v === date;
            return (
              <button type="button" key={v} onClick={() => setDate(v)} aria-pressed={on} className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border py-3 transition-colors ${on ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`}>
                <span className="text-[10px] uppercase tracking-[0.15em] opacity-70">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                <span className="font-serif text-2xl leading-none">{d.getDate()}</span>
                <span className="text-[10px] opacity-70">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-serif text-2xl">2 · Pick a time</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {slots === null ? Array.from({ length: 8 }, (_, i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-surface" />) : slots.map((s) => (
            <button type="button" key={s.slot} disabled={!s.available} aria-pressed={slot === s.slot} onClick={() => setSlot(s.slot)} className={`rounded-xl border px-3 py-2.5 text-sm transition-colors ${slot === s.slot ? "border-green bg-green text-cream" : s.available ? "border-line bg-white hover:border-gold" : "cursor-not-allowed border-line bg-surface text-muted line-through"}`}>{s.slot}</button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-serif text-2xl">3 · Your details</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><label className="eyebrow mb-1" htmlFor="b-name">Full name</label><input id="b-name" required className={field} value={f.name} onChange={set("name")} autoComplete="name" /></div>
          <div><label className="eyebrow mb-1" htmlFor="b-phone">Phone</label><input id="b-phone" required className={field} value={f.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" /></div>
          <div><label className="eyebrow mb-1" htmlFor="b-email">Email</label><input id="b-email" required type="email" className={field} value={f.email} onChange={set("email")} autoComplete="email" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="eyebrow mb-1" htmlFor="b-age">Age</label><input id="b-age" inputMode="numeric" className={field} value={f.age} onChange={set("age")} /></div>
            <div><label className="eyebrow mb-1" htmlFor="b-gender">Gender</label><select id="b-gender" className={field} value={f.gender} onChange={set("gender")}><option value="">—</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></div>
          </div>
          <div><label className="eyebrow mb-1" htmlFor="b-doc">Doctor</label><select id="b-doc" className={field} value={f.doctor} onChange={set("doctor")}><option value="">Any available</option>{doctors.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
          <div><label className="eyebrow mb-1" htmlFor="b-concern">Health concern</label><input id="b-concern" className={field} value={f.concern} onChange={set("concern")} placeholder="e.g. Acidity, hair fall" /></div>
        </div>
        <fieldset className="mt-4"><legend className="eyebrow mb-2">Consultation mode</legend>
          <div className="flex flex-wrap gap-2">{MODES.map(([v, l]) => <button type="button" key={v} aria-pressed={f.mode === v} onClick={() => setF({ ...f, mode: v })} className={`rounded-full border px-4 py-2 text-xs transition-colors ${f.mode === v ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`}>{l}</button>)}</div>
        </fieldset>
        <div className="mt-4"><label className="eyebrow mb-1" htmlFor="b-notes">Tell us more (optional)</label><textarea id="b-notes" rows={3} className={field} value={f.notes} onChange={set("notes")} placeholder="Symptoms, how long, current medicines…" /></div>
      </div>

      {err && <p role="alert" className="text-sm text-logo-red">{err}</p>}
      <button className="btn-primary w-full sm:w-auto" disabled={state === "busy"}>{state === "busy" ? "Booking…" : "Book appointment"}</button>
    </form>
  );
}
