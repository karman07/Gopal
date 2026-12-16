"use client";
import { track } from "@/lib/track";

import type { Pack, Product } from "@/lib/types";
import { imgUrl } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { addItem, openCart, setQty } from "@/store/slices";

export function lineFor(product: Product, pack: Pack) {
  return { productId: product._id, slug: product.slug, name: product.name, image: imgUrl(product.images?.[0]), packLabel: pack.label, price: pack.price, mrp: pack.mrp, maxQty: pack.stock };
}

/** "Add to cart" pill that becomes a - qty + stepper once the line is in the cart. */
export default function AddToCart({ product, pack, compact = false, openDrawer = false }: { product: Product; pack: Pack; compact?: boolean; openDrawer?: boolean }) {
  const dispatch = useAppDispatch();
  const qty = useAppSelector((s) => s.cart.items.find((i) => i.productId === product._id && i.packLabel === pack.label)?.qty ?? 0);
  const out = pack.stock <= 0;
  const base = compact ? "px-5 py-2.5 text-[10px]" : "px-8 py-3.5 text-[11px]";

  if (out) return <span className={`btn-secondary pointer-events-none opacity-60 ${base}`}>Out of stock</span>;
  if (qty === 0) {
    return (
      <button
        type="button"
        className={`btn-primary ${base}`}
        onClick={() => {
          dispatch(addItem(lineFor(product, pack)));
          track({ type: "add_to_cart", name: product.name });
          if (openDrawer) dispatch(openCart());
        }}
      >
        Add to cart
      </button>
    );
  }
  const step = (d: number) => dispatch(setQty({ productId: product._id, packLabel: pack.label, qty: qty + d }));
  return (
    <div className={`inline-flex items-center justify-between gap-4 rounded-full bg-green text-white ${compact ? "px-3 py-1.5" : "px-4 py-2.5"}`}>
      <button type="button" aria-label="Decrease quantity" className="size-7 text-lg leading-none transition-colors duration-500 hover:text-gold" onClick={() => step(-1)}>−</button>
      <span className="min-w-4 text-center text-xs font-medium">{qty}</span>
      <button type="button" aria-label="Increase quantity" disabled={qty >= pack.stock} className="size-7 text-lg leading-none transition-colors duration-500 hover:text-gold disabled:opacity-40" onClick={() => step(1)}>+</button>
    </div>
  );
}
