"use client";
import SmartImg from "@/components/ui/SmartImg";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { imgUrl, rupees, type Product } from "@/lib/types";

const POPULAR = ["Churna", "Hair oil", "Immunity", "Digestion", "Stress"];

/** Full-width search panel with live product suggestions. */
export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  }, [open, onClose]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setItems([]); setBusy(false); return; }
    setBusy(true);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      api<{ items: Product[] }>(`/products?q=${encodeURIComponent(term)}&limit=6`)
        .then((r) => { if (!ctl.signal.aborted) { setItems(r.items); track({ type: "search", name: term, meta: { results: r.items.length } }); } })
        .catch(() => setItems([]))
        .finally(() => !ctl.signal.aborted && setBusy(false));
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  const go = (term: string) => { onClose(); router.push(`/products?q=${encodeURIComponent(term)}`); };

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-green-deep/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <div role="dialog" aria-label="Search" className={`absolute inset-x-0 top-0 max-h-[90vh] overflow-y-auto bg-cream shadow-xl transition-transform duration-300 ${open ? "translate-y-0" : "-translate-y-full"}`}>
        <div className="container-x py-5 md:py-8">
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q.trim()); }} className="flex items-center gap-3 border-b-2 border-green pb-2">
            <Icon name="search" size={22} />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products, concerns, herbs…" aria-label="Search products" className="min-w-0 flex-1 bg-transparent py-2 font-serif text-xl outline-none placeholder:text-muted/70 md:text-3xl" />
            <button type="button" aria-label="Close search" onClick={onClose} className="p-2"><Icon name="close" size={22} /></button>
          </form>

          {q.trim().length < 2 ? (
            <div className="py-6">
              <p className="eyebrow mb-3">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((t) => <button key={t} type="button" onClick={() => go(t)} className="rounded-full border border-line bg-white px-4 py-2 text-xs transition-colors hover:border-gold">{t}</button>)}
              </div>
            </div>
          ) : (
            <div className="py-5">
              {busy && items.length === 0 ? <p className="text-sm text-muted">Searching…</p>
                : items.length === 0 ? <p className="text-sm text-muted">No products found for “{q.trim()}”. Try another word.</p>
                : (
                  <>
                    <ul className="grid gap-3 md:grid-cols-2">
                      {items.map((p) => (
                        <li key={p._id}>
                          <Link href={`/products/${p.slug}`} onClick={onClose} className="flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-surface">
                            <span className="size-16 shrink-0 overflow-hidden rounded-lg bg-surface">
                              {p.images?.[0] && <SmartImg src={imgUrl(p.images[0])} alt="" className="size-full object-cover" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-serif text-lg">{p.name}</span>
                              <span className="block text-xs text-muted">{p.category?.name} · from {rupees(p.minPrice)}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => go(q.trim())} className="btn-secondary mt-4">See all results for “{q.trim()}”</button>
                  </>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
