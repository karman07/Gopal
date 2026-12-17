"use client";

import { useState } from "react";
import { API_BASE_URL } from "@/app/constants";
import { SECTION_COPY } from "@/lib/copy";

export default function Newsletter({ eyebrow = SECTION_COPY.newsletter.eyebrow, title = SECTION_COPY.newsletter.title }: { eyebrow?: string; title?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      const res = await fetch(`${API_BASE_URL}/newsletter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <section className="bg-green-deep py-16 text-cream md:py-28">
      <div className="container-x mx-auto max-w-xl text-center">
        <span className="eyebrow mb-3">{eyebrow}</span>
        <h2 className="heading-xl">{title}</h2>
        <p className="mt-3 text-sm font-light text-cream/70">New arrivals and seasonal guidance. No spam.</p>
        {state === "done" ? (
          <p className="mt-8 text-sm text-gold">Thank you. You are on the list.</p>
        ) : (
          <form onSubmit={submit} className="mt-8 flex items-end gap-4 border-b border-cream/40 pb-2 focus-within:border-gold">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email"
              aria-label="Email"
              className="w-full bg-transparent text-sm font-light outline-none placeholder:text-cream/50"
            />
            <button disabled={state === "busy"} className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold disabled:opacity-50">
              Subscribe
            </button>
          </form>
        )}
        {state === "error" && <p className="mt-3 text-xs text-cream/70">Could not subscribe right now. Please try again.</p>}
      </div>
    </section>
  );
}
