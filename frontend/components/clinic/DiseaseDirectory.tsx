"use client";
import SmartImg from "@/components/ui/SmartImg";

import Link from "next/link";
import { useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { imgUrl, type Disease } from "@/lib/types";

/** Searchable A–Z directory with concern filter. */
export default function DiseaseDirectory({ diseases }: { diseases: Disease[] }) {
  const [q, setQ] = useState("");
  const [concern, setConcern] = useState("");
  const concerns = useMemo(() => [...new Map(diseases.filter((d) => d.concern).map((d) => [d.concern!.slug, d.concern!.name])).entries()], [diseases]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return diseases.filter((d) => (!concern || d.concern?.slug === concern) && (!t || d.name.toLowerCase().includes(t) || d.summary?.toLowerCase().includes(t))).sort((a, b) => a.name.localeCompare(b.name));
  }, [diseases, q, concern]);
  const groups = useMemo(() => {
    const m = new Map<string, Disease[]>();
    for (const d of list) m.set(d.name[0].toUpperCase(), [...(m.get(d.name[0].toUpperCase()) ?? []), d]);
    return [...m.entries()];
  }, [list]);
  const chip = (on: boolean) => `shrink-0 rounded-full border px-4 py-2 text-xs transition-colors ${on ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`;

  return (
    <>
      <div className="mx-auto mb-6 flex max-w-xl items-center gap-3 rounded-full border border-line bg-white px-5 py-3 focus-within:border-gold">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a condition, e.g. acidity, hair fall…" aria-label="Search diseases" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        {q && <button type="button" onClick={() => setQ("")} aria-label="Clear" className="text-muted"><Icon name="close" size={16} /></button>}
      </div>
      <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:justify-center md:px-0">
        <button type="button" className={chip(!concern)} onClick={() => setConcern("")}>All</button>
        {concerns.map(([slug, name]) => <button key={slug} type="button" className={chip(concern === slug)} onClick={() => setConcern(slug)}>{name}</button>)}
      </div>
      {groups.length > 0 && (
        <nav aria-label="Jump to letter" className="sticky top-16 z-10 -mx-5 mb-8 flex gap-2 overflow-x-auto bg-cream/95 px-5 py-3 backdrop-blur md:top-20 md:mx-0 md:flex-wrap md:justify-center md:px-0">
          {groups.map(([l]) => <a key={l} href={`#l-${l}`} className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white text-sm transition-colors hover:border-gold">{l}</a>)}
        </nav>
      )}
      {groups.length === 0 ? (
        <div className="py-16 text-center"><p className="font-serif text-2xl">No condition found</p><p className="mt-2 text-sm text-muted">Not listed? <Link href="/consultation" className="text-green underline">Ask our vaidya</Link>.</p></div>
      ) : groups.map(([l, items]) => (
        <div key={l} id={`l-${l}`} className="mb-10 scroll-mt-40">
          <h2 className="mb-4 border-b border-line pb-2 font-serif text-4xl text-gold">{l}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((d) => (
              <li key={d._id}>
                <Link href={`/diseases/${d.slug}`} className="group flex h-full gap-4 rounded-2xl border border-line bg-white p-3 transition-shadow hover:shadow-lg">
                  <span className="size-20 shrink-0 overflow-hidden rounded-xl bg-surface">{d.image && <SmartImg src={imgUrl(d.image)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />}</span>
                  <span className="min-w-0 py-1">
                    <span className="block font-serif text-xl leading-tight">{d.name}</span>
                    {d.concern && <span className="mt-0.5 block text-[10px] uppercase tracking-[0.18em] text-gold">{d.concern.name}</span>}
                    <span className="mt-1 line-clamp-2 block text-xs text-muted">{d.summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
