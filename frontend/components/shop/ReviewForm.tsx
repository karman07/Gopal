"use client";
import SmartImg from "@/components/ui/SmartImg";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/app/constants";
import { api } from "@/lib/client";
import { imgUrl } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openAuth } from "@/store/slices";

interface Mine { _id: string; rating: number; text?: string; images?: string[]; status: string }
const MAX = 4;

/** Review box: only customers who bought the product can write one, and they can edit or remove it later. */
export default function ReviewForm({ productId, slug }: { productId: string; slug: string }) {
  const dispatch = useAppDispatch();
  const { token, user } = useAppSelector((s) => s.auth);
  const [status, setStatus] = useState<{ canReview: boolean; mine: Mine | null } | null>(null);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    if (!token) { setStatus(null); return; }
    api<{ canReview: boolean; mine: Mine | null }>(`/products/${slug}/review-status`, { token }).then((s) => {
      setStatus(s);
      if (s.mine) { setRating(s.mine.rating); setText(s.mine.text ?? ""); setImages(s.mine.images ?? []); }
    }).catch(() => setStatus({ canReview: false, mine: null }));
  }, [token, slug]);
  useEffect(load, [load]);

  if (!token) return <div><p className="mb-3 text-sm text-muted">Bought this product? Sign in to share your experience.</p><button className="btn-secondary" onClick={() => dispatch(openAuth())}>Sign in to review</button></div>;
  if (!status) return <div className="h-24 animate-pulse rounded-2xl bg-surface" />;
  if (!status.canReview) return <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">Only customers who have bought this product can review it. Order it and come back after it arrives.</p>;

  const mine = status.mine;
  if (mine && !editing) {
    return (
      <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Your review · {mine.status === "approved" ? "Published" : mine.status === "hidden" ? "Hidden" : "Awaiting approval"}</p>
        <div className="text-gold">{"★".repeat(mine.rating)}<span className="text-line">{"★".repeat(5 - mine.rating)}</span></div>
        {mine.text && <p className="text-sm">{mine.text}</p>}
        {!!mine.images?.length && <div className="flex flex-wrap gap-2">{mine.images.map((u) => <SmartImg key={u} src={imgUrl(u)} alt="Your photo" className="size-16 rounded-lg border border-line object-cover" />)}</div>}
        <div className="flex gap-3"><button className="btn-secondary" onClick={() => { setEditing(true); setMsg(""); }}>Edit review</button>
          <button className="text-xs text-logo-red underline" onClick={async () => { if (!confirm("Delete your review?")) return; try { await api(`/reviews/${mine._id}`, { method: "DELETE", token }); setText(""); setImages([]); setRating(5); load(); } catch (e) { setMsg((e as Error).message); } }}>Delete</button></div>
        {msg && <p className="text-sm text-muted">{msg}</p>}
      </div>
    );
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setMsg("");
    try {
      const out: string[] = [];
      for (const f of Array.from(files).slice(0, MAX - images.length)) {
        const fd = new FormData(); fd.append("file", f);
        const r = await fetch(`${API_BASE_URL}/reviews/images`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        const j = await r.json();
        if (!r.ok) throw new Error(Array.isArray(j.message) ? j.message.join(", ") : j.message);
        out.push(j.url);
      }
      setImages((s) => [...s, ...out]);
    } catch (e) { setMsg((e as Error).message); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      try {
        const body = { rating, text: text || undefined, images };
        const r = mine
          ? await api<{ note: string }>(`/reviews/${mine._id}`, { method: "PATCH", token, body })
          : await api<{ note: string }>("/reviews", { token, body: { ...body, productId, name: user?.name ?? undefined } });
        setMsg(r.note); setEditing(false); load();
      } catch (err) { setMsg((err as Error).message); }
    }}>
      <p className="text-xs uppercase tracking-[0.18em] text-green">✓ Verified buyer{mine ? " · editing your review" : ""}</p>
      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={n === rating} aria-label={`${n} stars`} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? "text-gold" : "text-line"}`}>★</button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={3} placeholder="Share your experience" className="w-full rounded-2xl border border-line bg-white p-4 text-sm outline-none focus:border-gold" />
      <div>
        <div className="flex flex-wrap gap-2">
          {images.map((u) => (
            <span key={u} className="relative">
              <SmartImg src={imgUrl(u)} alt="Review photo" className="size-16 rounded-lg border border-line object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setImages((s) => s.filter((x) => x !== u))} className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-green text-[11px] text-cream">×</button>
            </span>
          ))}
          {images.length < MAX && (
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="grid size-16 place-items-center rounded-lg border border-dashed border-line text-xs text-muted hover:border-gold">{uploading ? "…" : "+ Photo"}</button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => upload(e.target.files)} />
        <p className="mt-1 text-xs text-muted">Add up to {MAX} photos.</p>
      </div>
      <div className="flex gap-3">
        <button className="btn-primary" disabled={uploading}>{mine ? "Save changes" : "Submit review"}</button>
        {mine && <button type="button" className="btn-secondary" onClick={() => { setEditing(false); load(); }}>Cancel</button>}
      </div>
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </form>
  );
}
