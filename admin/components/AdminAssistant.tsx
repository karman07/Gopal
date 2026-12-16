"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Icon from "@/components/Icon";
import { api } from "@/lib/api";

interface Turn { from: "me" | "bot"; text: string; source?: string }
const KEY = "gopal.admin.assistant";
const HELLO: Turn = { from: "bot", text: "Hello! I am your business assistant. Ask me about sales, orders and transactions, customers, stock, website visitors, or what customers are asking the chatbot." };
const SUGGEST = ["How much did we sell this week?", "Show my latest orders and payments", "Which products sell the most?", "How many people visited my website?", "What are customers asking the chatbot?", "Which products are low on stock?", "Where do visitors drop off before buying?"];

/** **bold** and bullet lines, nothing else. */
function Rich({ text }: { text: string }) {
  return <>{text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((p, j) => (p.startsWith("**") ? <b key={j}>{p.slice(2, -2)}</b> : <span key={j}>{p}</span>));
    return <p key={i} className={line.trim() ? (/^\s*[*•-]\s/.test(line) ? "pl-3" : "") : "h-2"}>{parts}</p>;
  })}</>;
}

/** Chat with the business data: sales, transactions, customers, stock and website analytics. */
export function AssistantPanel({ days = 30, className = "" }: { days?: number; className?: string }) {
  const { token } = useAuth();
  const [turns, setTurns] = useState<Turn[]>([HELLO]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const t = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); if (Array.isArray(t) && t.length) setTurns(t); } catch { /* ignore */ } }, []);
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(turns.slice(-30))); } catch { /* ignore */ } end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [turns, busy]);

  async function send(text: string) {
    text = text.trim(); if (!text || busy) return;
    const history = turns.filter((t) => t !== HELLO).slice(-8).map((t) => ({ from: t.from, text: t.text }));
    setQ(""); setBusy(true); setTurns((t) => [...t, { from: "me", text }]);
    try {
      const r = await api("/admin/analytics/ask", { method: "POST", body: { question: text, days, history }, token });
      setTurns((t) => [...t, { from: "bot", text: r.answer, source: r.source }]);
    } catch (e) { setTurns((t) => [...t, { from: "bot", text: `Sorry, that failed: ${(e as Error).message}` }]); }
    finally { setBusy(false); }
  }

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" data-lenis-prevent>
        {turns.map((m, i) => (
          <div key={i} className={m.from === "me" ? "flex justify-end" : "flex"}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.from === "me" ? "bg-green text-white" : "bg-surface"}`}>
              <Rich text={m.text} />
              {m.source === "rules" && <span className="mt-2 block text-[11px] text-muted">Basic answer. Save a Gemini key in Settings for full AI answers.</span>}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-muted">Thinking…</p>}
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3">
        <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs hover:border-gold">{s}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-2">
          <input className="input" placeholder={`Ask about the last ${days} day${days > 1 ? "s" : ""}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          <button disabled={busy || !q.trim()} className="btn btn-primary">Ask</button>
        </form>
        {turns.length > 1 && <button onClick={() => { setTurns([HELLO]); sessionStorage.removeItem(KEY); }} className="mt-2 text-[11px] text-muted underline">Clear chat</button>}
      </div>
    </div>
  );
}

/** Floating launcher available on every admin page. */
export default function AdminAssistant() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen((o) => !o)} aria-label="Business assistant" aria-expanded={open} className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-green px-5 py-3 text-sm font-medium text-white shadow-xl hover:bg-green-hover">
        <Icon name={open ? "close" : "reviews"} size={18} />{open ? "Close" : "Ask assistant"}
      </button>
      {open && (
        <div role="dialog" aria-label="Business assistant" className="fixed bottom-20 right-5 z-30 flex h-[min(36rem,calc(100svh-7rem))] w-[min(26rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
          <div className="bg-green px-4 py-3 text-white"><p className="font-serif text-lg">Business assistant</p><p className="text-[11px] opacity-70">Sales · orders · customers · website · chat insights</p></div>
          <AssistantPanel className="min-h-0 flex-1" />
        </div>
      )}
    </>
  );
}
