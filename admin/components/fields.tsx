"use client";

import { useState } from "react";
import { uploadImage, imgUrl } from "@/lib/api";
import { useAuth } from "./AuthProvider";
import Icon from "./Icon";

export function ImageUpload({ value, onChange, multiple = false }: { value: string | string[] | undefined; onChange: (v: any) => void; multiple?: boolean }) {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = multiple ? ((value as string[]) ?? []) : value ? [value as string] : [];

  async function pick(files: FileList | null) {
    if (!files?.length || !token) return;
    setBusy(true); setErr("");
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await uploadImage(f, token));
      onChange(multiple ? [...list, ...urls] : urls[0]);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {list.map((u, i) => (
          <div key={u + i} className="group relative size-24 overflow-hidden rounded-xl border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgUrl(u)} alt="" className="size-full object-cover" />
            <button type="button" aria-label="Remove image" title="Remove" className="absolute right-1 top-1 hidden size-7 place-items-center rounded-lg bg-white/95 text-logo-red shadow group-hover:grid"
              onClick={() => onChange(multiple ? list.filter((_, k) => k !== i) : "")}><Icon name="trash" size={14} /></button>
            {multiple && i === 0 && <span className="absolute bottom-1 left-1 rounded bg-green px-1.5 py-0.5 text-[9px] font-medium text-white">Cover</span>}
            {multiple && i > 0 && <button type="button" aria-label="Make earlier" title="Move earlier" className="absolute bottom-1 left-1 hidden size-6 rounded-lg bg-white text-xs shadow group-hover:block" onClick={() => { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }}>←</button>}
          </div>
        ))}
        {(multiple || list.length === 0) && (
          <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gold text-center text-[11px] text-gold hover:bg-surface-2">
            <Icon name="upload" size={18} />{busy ? "Uploading…" : "Add image"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple={multiple} className="sr-only" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {err && <p role="alert" className="mt-2 text-xs text-logo-red">{err}</p>}
    </div>
  );
}

export interface Pack { label: string; price: number; mrp?: number; stock: number; sku?: string }

export function PackEditor({ value, onChange }: { value: Pack[]; onChange: (v: Pack[]) => void }) {
  const rows = value?.length ? value : [];
  const set = (i: number, k: keyof Pack, v: string) => onChange(rows.map((r, idx) => (idx === i ? { ...r, [k]: k === "label" || k === "sku" ? v : v === "" ? undefined : Number(v) } as Pack : r)));
  return (
    <div className="space-y-2">
      <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_1.2fr_auto] gap-2 text-[11px] font-medium text-muted sm:grid"><span>Size</span><span>Price ₹</span><span>MRP ₹</span><span>Stock</span><span>SKU</span><span /></div>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1.2fr_1fr_1fr_1fr_1.2fr_auto]">
          <input aria-label="Size" className="input" placeholder="50g" value={r.label} onChange={(e) => set(i, "label", e.target.value)} />
          <input aria-label="Price" className="input" type="number" min={0} value={r.price ?? ""} onChange={(e) => set(i, "price", e.target.value)} />
          <input aria-label="MRP" className="input" type="number" min={0} value={r.mrp ?? ""} onChange={(e) => set(i, "mrp", e.target.value)} />
          <input aria-label="Stock" className="input" type="number" min={0} value={r.stock ?? 0} onChange={(e) => set(i, "stock", e.target.value)} />
          <input aria-label="SKU" className="input" value={r.sku ?? ""} onChange={(e) => set(i, "sku", e.target.value)} />
          <button type="button" aria-label="Remove pack" title="Remove" className="grid size-10 place-items-center rounded-lg text-logo-red hover:bg-logo-red/10" onClick={() => onChange(rows.filter((_, k) => k !== i))}><Icon name="trash" size={16} /></button>
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onChange([...rows, { label: "", price: 0, stock: 0 }])}><Icon name="plus" size={14} /> Add pack size</button>
    </div>
  );
}
