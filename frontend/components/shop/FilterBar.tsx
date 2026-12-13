"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import Icon from "@/components/Icon";
import type { Taxo } from "@/lib/types";

const DOSHAS: Taxo[] = [
  { _id: "vata", name: "Vata", slug: "vata" },
  { _id: "pitta", name: "Pitta", slug: "pitta" },
  { _id: "kapha", name: "Kapha", slug: "kapha" },
];
const PRICE_PRESETS: [string, string, string][] = [["Under ₹300", "", "300"], ["₹300 – ₹600", "300", "600"], ["Over ₹600", "600", ""]];
const SORTS: [string, string][] = [["new", "Newest"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["name", "Name A–Z"]];

const trigger = "inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] outline-none transition-colors duration-300 hover:border-gold focus-visible:border-gold";

/** Popover that closes on outside click / Escape. */
function Popover({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className={`${trigger} ${count ? "border-green bg-green text-cream hover:border-green" : "border-line bg-white"}`}>
        {label}
        {!!count && <span className="grid size-5 place-items-center rounded-full bg-cream text-[10px] font-semibold text-green">{count}</span>}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      {open && <div className="absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-line bg-white p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.25)]">{children}</div>}
    </div>
  );
}

function Checks({ items, selected, onToggle }: { items: Taxo[]; selected: string[]; onToggle: (slug: string) => void }) {
  return (
    <ul className="max-h-64 overflow-y-auto">
      {items.map((it) => {
        const on = selected.includes(it.slug);
        return (
          <li key={it.slug}>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface">
              <input type="checkbox" className="peer sr-only" checked={on} onChange={() => onToggle(it.slug)} />
              <span className={`grid size-4 shrink-0 place-items-center rounded border transition-colors ${on ? "border-green bg-green" : "border-line bg-white"} peer-focus-visible:ring-2 peer-focus-visible:ring-gold`}>
                {on && <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5.2l2 2L8 3" fill="none" stroke="#fff" strokeWidth="1.5" /></svg>}
              </span>
              {it.name}
            </label>
          </li>
        );
      })}
    </ul>
  );
}

export default function FilterBar({ categories, concerns, total }: { categories: Taxo[]; concerns: Taxo[]; total?: number }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const push = (mut: (n: URLSearchParams) => void) => {
    const n = new URLSearchParams(sp.toString());
    mut(n);
    n.delete("page");
    const qs = n.toString();
    start(() => router.push(qs ? `${path}?${qs}` : path, { scroll: false }));
  };
  const toggle = (k: string, slug: string) => push((n) => {
    const cur = list(k);
    const next = cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug];
    next.length ? n.set(k, next.join(",")) : n.delete(k);
  });
  const setOne = (k: string, v: string | null) => push((n) => (v ? n.set(k, v) : n.delete(k)));

  // search: debounced, kept in sync with the URL
  const urlQ = sp.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  useEffect(() => setQ(urlQ), [urlQ]);
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const t = setTimeout(() => setOne("q", q.trim() || null), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const min = sp.get("minPrice") ?? "";
  const max = sp.get("maxPrice") ?? "";
  const [pMin, setPMin] = useState(min);
  const [pMax, setPMax] = useState(max);
  useEffect(() => { setPMin(min); setPMax(max); }, [min, max]);
  const setPrice = (a: string, b: string) => push((n) => { a ? n.set("minPrice", a) : n.delete("minPrice"); b ? n.set("maxPrice", b) : n.delete("maxPrice"); });

  const cats = list("category"), cons = list("concern"), doshas = list("dosha");
  const inStock = sp.get("inStock") === "true";
  const sort = sp.get("sort") ?? "new";
  const priceLabel = min || max ? `${min ? `₹${min}` : "Any"} – ${max ? `₹${max}` : "Any"}` : "";
  const nameOf = (items: Taxo[], slug: string) => items.find((i) => i.slug === slug)?.name ?? slug;

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...cats.map((s) => ({ key: `c-${s}`, label: nameOf(categories, s), remove: () => toggle("category", s) })),
    ...cons.map((s) => ({ key: `n-${s}`, label: nameOf(concerns, s), remove: () => toggle("concern", s) })),
    ...doshas.map((s) => ({ key: `d-${s}`, label: nameOf(DOSHAS, s), remove: () => toggle("dosha", s) })),
    ...(priceLabel ? [{ key: "price", label: priceLabel, remove: () => setPrice("", "") }] : []),
    ...(inStock ? [{ key: "stock", label: "In stock", remove: () => setOne("inStock", null) }] : []),
    ...(urlQ ? [{ key: "q", label: `“${urlQ}”`, remove: () => setOne("q", null) }] : []),
  ];

  const field = "w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:border-gold";
  return (
    <div className={`mb-10 space-y-4 transition-opacity ${pending ? "opacity-70" : ""}`} role="search" aria-label="Search and filter products">
      <form onSubmit={(e) => { e.preventDefault(); setOne("q", q.trim() || null); }} className="relative">
        <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" size={18} /></span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search churna, oils, ashwagandha…"
          aria-label="Search products"
          className="w-full rounded-full border border-line bg-white py-3.5 pl-13 pr-12 text-sm outline-none transition-colors duration-300 placeholder:text-muted/70 hover:border-gold focus:border-gold [&::-webkit-search-cancel-button]:appearance-none"
          style={{ paddingLeft: "3.25rem" }}
        />
        {q && <button type="button" aria-label="Clear search" onClick={() => { setQ(""); setOne("q", null); }} className="absolute right-4 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface"><Icon name="close" size={16} /></button>}
      </form>

      <div className="flex flex-wrap items-center gap-2.5 md:gap-3">
        <Popover label="Category" count={cats.length}><Checks items={categories} selected={cats} onToggle={(s) => toggle("category", s)} /></Popover>
        <Popover label="Concern" count={cons.length}><Checks items={concerns} selected={cons} onToggle={(s) => toggle("concern", s)} /></Popover>
        <Popover label="Dosha" count={doshas.length}><Checks items={DOSHAS} selected={doshas} onToggle={(s) => toggle("dosha", s)} /></Popover>
        <Popover label="Price" count={priceLabel ? 1 : 0}>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {PRICE_PRESETS.map(([l, a, b]) => {
                const on = min === a && max === b;
                return <button key={l} type="button" onClick={() => setPrice(on ? "" : a, on ? "" : b)} className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${on ? "border-green bg-green text-cream" : "border-line hover:border-gold"}`}>{l}</button>;
              })}
            </div>
            <div className="flex items-center gap-2">
              <input className={field} inputMode="numeric" placeholder="Min ₹" aria-label="Minimum price" value={pMin} onChange={(e) => setPMin(e.target.value.replace(/\D/g, ""))} />
              <span className="text-muted">–</span>
              <input className={field} inputMode="numeric" placeholder="Max ₹" aria-label="Maximum price" value={pMax} onChange={(e) => setPMax(e.target.value.replace(/\D/g, ""))} />
            </div>
            <button type="button" className="btn-primary w-full !py-2.5" onClick={() => setPrice(pMin, pMax)}>Apply</button>
          </div>
        </Popover>

        <button type="button" role="switch" aria-checked={inStock} onClick={() => setOne("inStock", inStock ? null : "true")} className={`${trigger} ${inStock ? "border-green bg-green text-cream hover:border-green" : "border-line bg-white"}`}>
          <span className={`relative h-4 w-7 rounded-full transition-colors ${inStock ? "bg-gold" : "bg-line"}`}><span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all ${inStock ? "left-3.5" : "left-0.5"}`} /></span>
          In stock
        </button>

        <div className="ml-auto">
          <Popover label={`Sort: ${SORTS.find(([v]) => v === sort)?.[1] ?? "Newest"}`}>
            <ul>
              {SORTS.map(([v, l]) => (
                <li key={v}>
                  <button type="button" onClick={() => setOne("sort", v === "new" ? null : v)} className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-surface ${sort === v ? "font-medium text-green" : ""}`}>
                    {l}{sort === v && <span aria-hidden="true">✓</span>}
                  </button>
                </li>
              ))}
            </ul>
          </Popover>
        </div>
      </div>

      <div className="flex min-h-7 flex-wrap items-center gap-2" aria-live="polite">
        {typeof total === "number" && <span className="mr-1 text-xs text-muted">{total} {total === 1 ? "product" : "products"}</span>}
        {chips.map((c) => (
          <button key={c.key} type="button" onClick={c.remove} className="group inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs transition-colors hover:bg-line" aria-label={`Remove filter ${c.label}`}>
            {c.label}<span aria-hidden="true" className="text-muted group-hover:text-green">×</span>
          </button>
        ))}
        {chips.length > 0 && <button type="button" onClick={() => start(() => router.push(path, { scroll: false }))} className="text-xs text-muted underline underline-offset-4 hover:text-green">Clear all</button>}
      </div>
    </div>
  );
}
