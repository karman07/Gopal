"use client";

import { useState } from "react";
import { api } from "@/lib/client";

/** Sends the message by email (Resend) to the shop's admins, with a copy to the sender. */
const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-gold";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy"); setErr("");
    try { await api("/contact", { body: { ...f, phone: f.phone || undefined } }); setState("done"); }
    catch (x) { setErr((x as Error).message); setState("idle"); }
  }
  if (state === "done") return <div className="card p-6 text-sm"><p className="font-serif text-2xl">Thank you</p><p className="mt-2 text-muted">Your message is on its way. We have emailed you a copy and will reply soon.</p></div>;
  return (
    <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
      <h2 className="font-serif text-2xl">Send us a message</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="eyebrow mb-1" htmlFor="c-name">Name</label><input id="c-name" required className={field} value={f.name} onChange={set("name")} autoComplete="name" /></div>
        <div><label className="eyebrow mb-1" htmlFor="c-email">Email</label><input id="c-email" required type="email" className={field} value={f.email} onChange={set("email")} autoComplete="email" /></div>
      </div>
      <div><label className="eyebrow mb-1" htmlFor="c-phone">Phone (optional)</label><input id="c-phone" className={field} value={f.phone} onChange={set("phone")} autoComplete="tel" /></div>
      <div><label className="eyebrow mb-1" htmlFor="c-msg">Message</label><textarea id="c-msg" required rows={4} className={field} value={f.message} onChange={set("message")} /></div>
      {err && <p role="alert" className="text-sm text-logo-red">{err}</p>}
      <button className="btn-primary" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
