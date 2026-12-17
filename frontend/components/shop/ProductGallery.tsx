"use client";

import { useRef, useState, ViewTransition } from "react";
import ProductImage from "./ProductImage";

const Arrow = ({ dir }: { dir: "l" | "r" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === "l" ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} /></svg>
);

/** Product gallery: any number of images, arrows, swipe, thumbnails and hover zoom. */
export default function ProductGallery({ images, name, slug }: { images: string[]; name: string; slug: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const touch = useRef<number | null>(null);
  const list = images.length ? images : [undefined];
  const many = list.length > 1;
  const go = (n: number) => setI((n + list.length) % list.length);

  return (
    <div>
      <div
        className="group relative aspect-[4/5] select-none overflow-hidden rounded-2xl border border-line bg-surface"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); touch.current = null; }}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
      >
        <ViewTransition name={`product-${slug}`} share="morph" default="none">
          <div key={i} className="size-full transition-transform duration-300 ease-out" style={zoom ? { transform: "scale(1.7)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}>
            <ProductImage fit="cover" src={list[i]} alt={`${name}${many ? `, image ${i + 1} of ${list.length}` : ""}`} className="size-full" />
          </div>
        </ViewTransition>
        {many && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => go(i - 1)} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-green opacity-100 shadow transition hover:bg-green hover:text-cream md:opacity-0 md:group-hover:opacity-100"><Arrow dir="l" /></button>
            <button type="button" aria-label="Next image" onClick={() => go(i + 1)} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-green opacity-100 shadow transition hover:bg-green hover:text-cream md:opacity-0 md:group-hover:opacity-100"><Arrow dir="r" /></button>
            <span className="absolute bottom-3 right-3 rounded-full bg-green-deep/70 px-3 py-1 text-[11px] text-cream backdrop-blur">{i + 1} / {list.length}</span>
          </>
        )}
      </div>
      {many && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {list.map((u, idx) => (
            <button key={idx} aria-label={`Image ${idx + 1}`} aria-current={idx === i} onClick={() => setI(idx)} className={`size-20 shrink-0 overflow-hidden rounded-xl border-2 bg-surface transition-all duration-300 ${idx === i ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}>
              <ProductImage fit="cover" src={u} alt="" className="size-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
