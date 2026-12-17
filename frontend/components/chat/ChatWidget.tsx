"use client";
import SmartImg from "@/components/ui/SmartImg";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { sessionId, track } from "@/lib/track";
import { imgUrl, rupees } from "@/lib/types";
import { openAuth } from "@/store/slices";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ArrowIcon, AssistantAvatar, BagIcon, ChatBubbleIcon, CloseIcon, LeafIcon, MinimizeIcon, RefreshIcon, SendIcon, SparkIcon, StethoscopeIcon, TruckIcon } from "./ChatIcons";

interface Card { name: string; slug: string; price: number; image?: string; category?: string }
interface Msg { id: number; from: "me" | "bot"; text: string; products?: Card[]; links?: { label: string; href: string }[] }

const WELCOME: Msg = { id: 0, from: "bot", text: "Hello! 🙏 I'm your Gopal assistant. Ask me about our products, booking a consultation, your orders or your appointments. I only share what we actually have and cannot give medical advice." };
const ASKS = [
  { label: "Digestion care", icon: <LeafIcon />, q: "Something for digestion" },
  { label: "Boost immunity", icon: <SparkIcon />, q: "Products for immunity" },
  { label: "Hair & skin", icon: <BagIcon />, q: "Hair and skin care products" },
];
const LINKS = [
  { label: "Track my order", icon: <TruckIcon />, href: "/orders" },
  { label: "Talk to a vaidya", icon: <StethoscopeIcon />, href: "/consultation" },
];

/** Floating assistant. Answers come from the live catalogue; it gives no medical advice. */
export default function ChatWidget() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<{ hour: number; day: number } | null>(null);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME]);
  const [unread, setUnread] = useState(true);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(1);

  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, busy, open]);
  useEffect(() => {
    if (open) { track({ type: "chat_open" }); setUnread(false); setTip(false); input.current?.focus(); return; }
    const a = setTimeout(() => setTip(true), 5000), b = setTimeout(() => setTip(false), 14000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const ask = useCallback(async (q: string) => {
    q = q.trim();
    if (!token) { dispatch(openAuth()); return; }
    if (!q || busy) return;
    setText(""); setBusy(true);
    setMsgs((m) => [...m, { id: seq.current++, from: "me", text: q }]);
    try {
      const r = await api<{ reply: string; products: Card[]; links?: { label: string; href: string }[]; remaining?: { hour: number; day: number } }>("/chat", { token, body: { message: q, sid: sessionId() } });
      setMsgs((m) => [...m, { id: seq.current++, from: "bot", text: r.reply, products: r.products, links: r.links }]);
      if (r.remaining) setLeft(r.remaining);
    } catch (e) {
      const status = (e as { status?: number }).status;
      const expired = status === 401;
      if (status === 429) { setLeft({ hour: 0, day: 0 }); setMsgs((m) => [...m, { id: seq.current++, from: "bot", text: (e as Error).message }]); return; }
      setMsgs((m) => [...m, { id: seq.current++, from: "bot", text: expired ? "Your session has expired. Please sign in again to continue chatting." : "Sorry, I could not answer just now. Please try again in a moment." }]);
      if (expired) dispatch(openAuth());
    } finally { setBusy(false); }
  }, [busy, token, dispatch]);

  const reset = () => { setMsgs([WELCOME]); setText(""); input.current?.focus(); };
  const fresh = msgs.length === 1;

  return (
    <>
      {/* Launcher */}
      <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-3 md:bottom-6 md:right-6">
        {tip && !open && (
          <button type="button" onClick={() => setOpen(true)} className="chat-tip hidden max-w-[14rem] rounded-2xl rounded-br-sm border border-line bg-white px-4 py-3 text-left text-sm shadow-lg sm:block">
            <span className="block font-serif text-base text-green">Need help choosing?</span>
            <span className="text-xs text-muted">Ask our Ayurveda assistant</span>
          </button>
        )}
        <button type="button" aria-label={open ? "Close assistant" : "Open assistant"} aria-expanded={open} onClick={() => setOpen((o) => !o)}
          className="group relative grid size-14 place-items-center rounded-full bg-green text-cream shadow-[0_12px_30px_-8px_rgba(20,41,29,0.6)] transition-transform duration-300 hover:scale-105 active:scale-95">
          {!open && <span aria-hidden="true" className="chat-ring absolute inset-0 rounded-full bg-green" />}
          <span className="relative">
            <span className={`absolute inset-0 grid place-items-center transition-all duration-300 ${open ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"}`}><CloseIcon size={24} /></span>
            <span className={`chat-sway grid place-items-center transition-opacity duration-300 ${open ? "opacity-0" : "opacity-100"}`}><ChatBubbleIcon /></span>
          </span>
          {unread && !open && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-cream bg-logo-red" />}
        </button>
      </div>

      {open && (
        <div role="dialog" aria-label="Gopal assistant" className="chat-pop fixed inset-x-3 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-40 flex h-[min(34rem,calc(100svh-12rem))] flex-col overflow-hidden rounded-3xl border border-line bg-cream shadow-[0_30px_70px_-20px_rgba(20,41,29,0.55)] sm:inset-x-auto sm:right-6 sm:w-[24rem] md:bottom-24">
          {/* Header */}
          <div className="relative flex items-center gap-3 overflow-hidden bg-green-deep px-4 py-3.5 text-cream">
            <svg aria-hidden="true" className="pointer-events-none absolute -right-6 -top-8 size-32 text-gold/15" viewBox="0 0 48 48" fill="currentColor"><path d="M24 4c6 6.5 8.6 13.5 0 26-8.6-12.5-6-19.5 0-26ZM24 30c-2-11-10-16-20-15 .4 9 6 15.6 20 15ZM24 30c2-11 10-16 20-15-.4 9-6 15.6-20 15Z" /></svg>
            <span className="relative"><AssistantAvatar size={42} /><span aria-hidden="true" className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-green-deep bg-emerald-400" /></span>
            <div className="relative min-w-0 flex-1">
              <p className="font-serif text-xl leading-tight">Gopal Assistant</p>
              <p className="text-[11px] text-cream/70">{token ? "Online · replies instantly" : "Sign in to chat"}</p>
            </div>
            {!fresh && <button type="button" onClick={reset} aria-label="Start a new chat" title="New chat" className="relative grid size-8 place-items-center rounded-full text-cream/80 transition-colors hover:bg-white/10 hover:text-white"><RefreshIcon /></button>}
            <button type="button" onClick={() => setOpen(false)} aria-label="Minimise" className="relative grid size-8 place-items-center rounded-full text-cream/80 transition-colors hover:bg-white/10 hover:text-white"><MinimizeIcon /></button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(circle_at_top,rgba(184,151,90,0.08),transparent_60%)] p-4 text-sm" data-lenis-prevent>
            {msgs.map((m) => (
              <div key={m.id} className={`chat-msg flex gap-2 ${m.from === "me" ? "justify-end" : ""}`}>
                {m.from === "bot" && <AssistantAvatar size={28} className="mt-0.5 shrink-0" />}
                <div className={`max-w-[82%] ${m.from === "me" ? "" : "space-y-2"}`}>
                  <p className={`whitespace-pre-line px-4 py-2.5 leading-relaxed ${m.from === "me" ? "rounded-2xl rounded-br-md bg-green text-cream" : "rounded-2xl rounded-tl-md border border-line bg-white text-green-deep shadow-sm"}`}>{m.text}</p>
                  {m.links?.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="inline-flex w-fit items-center gap-1.5 rounded-full border border-green bg-green px-3.5 py-2 text-xs text-cream transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold">{l.label} →</Link>
                  ))}
                  {m.products?.map((p) => (
                    <Link key={p.slug} href={`/products/${p.slug}`} onClick={() => setOpen(false)} className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-2 pr-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-md">
                      <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-surface">{p.image && <SmartImg src={imgUrl(p.image)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate font-serif text-base leading-tight">{p.name}</span><span className="text-xs text-muted">{p.category ? `${p.category} · ` : ""}from {rupees(p.price)}</span></span>
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-green transition-colors group-hover:bg-green group-hover:text-cream"><ArrowIcon /></span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}

            {!token && (
              <div className="chat-msg flex gap-2">
                <AssistantAvatar size={28} className="mt-0.5 shrink-0" />
                <p className="max-w-[82%] rounded-2xl rounded-tl-md border border-gold bg-white px-4 py-2.5 leading-relaxed text-green-deep shadow-sm">
                  To chat with me, please <button type="button" onClick={() => dispatch(openAuth())} className="font-semibold text-gold underline underline-offset-4">sign in here</button>. It takes less than a minute.
                </p>
              </div>
            )}

            {fresh && (
              <div className="chat-msg space-y-2 pl-9">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Quick questions</p>
                <div className="flex flex-wrap gap-2">
                  {ASKS.map((a) => <button key={a.label} type="button" onClick={() => ask(a.q)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-xs text-green transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow">{a.icon}{a.label}</button>)}
                  {LINKS.map((a) => <Link key={a.label} href={a.href} onClick={() => setOpen(false)} className="inline-flex items-center gap-1.5 rounded-full border border-green bg-green px-3.5 py-2 text-xs text-cream transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold hover:border-gold">{a.icon}{a.label}</Link>)}
                </div>
              </div>
            )}

            {busy && (
              <div className="chat-msg flex items-end gap-2" aria-live="polite">
                <AssistantAvatar size={28} className="shrink-0" />
                <span className="inline-flex items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3 shadow-sm" aria-label="Assistant is typing">
                  {[0, 1, 2].map((i) => <span key={i} className="chat-dot size-1.5 rounded-full bg-green" style={{ animationDelay: `${i * 0.16}s` }} />)}
                </span>
              </div>
            )}
            <div ref={end} />
          </div>

          {/* Composer */}
          {!token ? (
            <div className="border-t border-line bg-white/70 p-4 text-center backdrop-blur">
              <p className="text-sm text-green-deep">Please sign in to chat with our assistant.</p>
              <button type="button" onClick={() => dispatch(openAuth())} className="btn-primary mt-3 w-full justify-center">Sign in to start chatting</button>
              <p className="mt-2 text-[10px] text-muted">Quick sign-in with your phone number</p>
            </div>
          ) : (
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="border-t border-line bg-white/70 p-3 backdrop-blur">
            <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-4 pr-1 transition-colors focus-within:border-gold">
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask about products, orders or appointments…" aria-label="Message" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted/70" />
              <button aria-label="Send" disabled={busy || !text.trim()} className="grid size-9 place-items-center rounded-full bg-green text-cream transition-all duration-300 hover:bg-gold enabled:active:scale-90 disabled:opacity-40"><SendIcon /></button>
            </div>
            <p className="mt-2 text-center text-[10px] text-muted">{left && left.day < 999 && left.hour < 999 ? `${Math.min(left.hour, left.day)} message${Math.min(left.hour, left.day) === 1 ? "" : "s"} left for now · ` : ""}Shop and clinic help only · not a substitute for medical advice</p>
          </form>
          )}
        </div>
      )}
    </>
  );
}
