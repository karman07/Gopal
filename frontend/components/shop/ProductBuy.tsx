"use client";

import { useState } from "react";
import { rupees, type Product } from "@/lib/types";
import AddToCart from "./AddToCart";
import WishlistButton from "./WishlistButton";

export default function ProductBuy({ product }: { product: Product }) {
  const [i, setI] = useState(Math.max(0, product.packs.findIndex((p) => p.stock > 0)));
  const pack = product.packs[i];
  const off = pack.mrp && pack.mrp > pack.price ? Math.round(((pack.mrp - pack.price) / pack.mrp) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="font-serif text-4xl">{rupees(pack.price)}</span>
        {off > 0 && <><span className="text-sm text-muted line-through">{rupees(pack.mrp!)}</span><span className="text-xs font-semibold uppercase tracking-[0.15em] text-gold">{off}% off</span></>}
      </div>
      <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Inc. all taxes</span>

      <fieldset className="mt-7">
        <legend className="eyebrow mb-3">Pack size</legend>
        <div className="flex flex-wrap gap-2">
          {product.packs.map((p, idx) => (
            <button key={p.label} type="button" aria-pressed={idx === i} disabled={p.stock <= 0} onClick={() => setI(idx)}
              className={`rounded-full border px-5 py-2.5 text-xs uppercase tracking-[0.15em] transition-colors duration-500 disabled:opacity-40 ${idx === i ? "border-green bg-green text-white" : "border-line bg-white hover:border-gold"}`}>
              {p.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 flex items-center gap-3">
        <AddToCart product={product} pack={pack} openDrawer />
        <WishlistButton productId={product._id} className="border border-line" />
      </div>
      {pack.stock > 0 && pack.stock <= 5 && <p className="mt-3 text-xs text-logo-red">Only {pack.stock} left</p>}
    </div>
  );
}
