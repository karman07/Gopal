"use client";

import type { ReactNode } from "react";
import { ImageUpload } from "@/components/fields";
import Icon from "@/components/Icon";

export type FieldDef = { key: string; label: string; kind?: "text" | "textarea" | "image" | "number" | "select"; placeholder?: string; options?: [string, string][]; span?: boolean };

/** Add / remove / reorder any number of items, each with its own fields (and image upload). */
export default function ListEditor({ items, onChange, fields, blank, noun, titleKey, min = 0, hint }: {
  items: any[]; onChange: (v: any[]) => void; fields: FieldDef[]; blank: () => any; noun: string; titleKey: string; min?: number; hint?: ReactNode;
}) {
  const set = (i: number, k: string, val: unknown) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: val } : it)));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const a = [...items]; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  const remove = (i: number) => { if (items.length <= min) return; if (confirm(`Delete this ${noun}?`)) onChange(items.filter((_, j) => j !== i)); };
  const img = fields.find((f) => f.kind === "image");
  const rest = fields.filter((f) => f.kind !== "image");
  return (
    <div>
      {hint && <p className="mb-4 text-sm text-muted">{hint}</p>}
      {items.length === 0 && <p className="mb-4 rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">No {noun}s yet. This section is hidden on the website until you add one.</p>}
      <ol className="space-y-4">
        {items.map((it, i) => (
          <li key={i} className="rounded-2xl border border-line bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-full bg-green text-xs text-cream">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{it[titleKey] || `Untitled ${noun}`}</span>
              <button type="button" aria-label="Move up" title="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="btn btn-secondary btn-sm !px-2 disabled:opacity-30"><Icon name="up" size={15} /></button>
              <button type="button" aria-label="Move down" title="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="btn btn-secondary btn-sm !px-2 disabled:opacity-30"><Icon name="down" size={15} /></button>
              <button type="button" aria-label={`Delete ${noun}`} title="Delete" disabled={items.length <= min} onClick={() => remove(i)} className="btn btn-sm !px-2 text-red-700 hover:bg-red-50 disabled:opacity-30"><Icon name="trash" size={15} /></button>
            </div>
            <div className={img ? "grid gap-4 md:grid-cols-[11rem_1fr]" : ""}>
              {img && <div><span className="label">{img.label}</span><ImageUpload value={it[img.key]} onChange={(u: string) => set(i, img.key, u)} /></div>}
              <div className="grid gap-3 sm:grid-cols-2">
                {rest.map((f) => {
                  const id = `${noun}-${i}-${f.key}`;
                  const wide = f.span || f.kind === "textarea";
                  return (
                    <div key={f.key} className={wide ? "sm:col-span-2" : ""}>
                      <label className="label" htmlFor={id}>{f.label}</label>
                      {f.kind === "textarea" ? <textarea id={id} rows={2} className="input" placeholder={f.placeholder} value={it[f.key] ?? ""} onChange={(e) => set(i, f.key, e.target.value)} />
                        : f.kind === "select" ? <select id={id} className="input" value={it[f.key] ?? ""} onChange={(e) => set(i, f.key, e.target.value)}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                        : <input id={id} className="input" type={f.kind === "number" ? "number" : "text"} placeholder={f.placeholder} value={it[f.key] ?? ""} onChange={(e) => set(i, f.key, f.kind === "number" ? Number(e.target.value) : e.target.value)} />}
                    </div>
                  );
                })}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-secondary mt-4" onClick={() => onChange([...items, blank()])}><Icon name="plus" size={16} /> Add {noun}</button>
    </div>
  );
}
