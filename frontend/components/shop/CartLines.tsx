"use client";

import Link from "next/link";
import EmptyState from "@/components/EmptyState";
import ProductImage from "./ProductImage";
import { rupees } from "@/lib/types";
import { selectSubtotal, useAppDispatch, useAppSelector } from "@/store/hooks";
import { setQty } from "@/store/slices";

export default function CartLines({ onNavigate }: { onNavigate?: () => void }) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.cart.items);
  const hydrated = useAppSelector((s) => s.cart.hydrated);
  const subtotal = useAppSelector(selectSubtotal);

  if (!hydrated) return <p className="px-6 py-10 text-center text-sm text-muted">Loading…</p>;
  if (!items.length) {
    return (
      <div className={onNavigate ? "px-6" : ""}>
        <EmptyState kind="cart" compact={!!onNavigate} title="Your cart is empty" text="Add a few herbs, oils or churnas and they will wait for you here." cta="Shop now" onClick={onNavigate} />
      </div>
    );
  }
  const list = (
    <ul className="divide-y divide-line">
      {items.map((i) => (
        <li key={`${i.productId}:${i.packLabel}`} className="flex gap-4 py-5">
          <Link href={`/products/${i.slug}`} onClick={onNavigate} className="size-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface">
            <ProductImage src={i.image} alt={i.name} className="size-full p-2" />
          </Link>
          <div className="flex-1">
            <h3 className="font-serif text-lg leading-tight">{i.name}</h3>
            <p className="text-xs text-muted">{i.packLabel}</p>
            <div className="mt-2 flex items-center justify-between">
              <div className="inline-flex items-center gap-3 rounded-full border border-line px-2 py-0.5">
                <button aria-label="Decrease" className="size-6" onClick={() => dispatch(setQty({ productId: i.productId, packLabel: i.packLabel, qty: i.qty - 1 }))}>−</button>
                <span className="text-xs">{i.qty}</span>
                <button aria-label="Increase" disabled={i.qty >= i.maxQty} className="size-6 disabled:opacity-40" onClick={() => dispatch(setQty({ productId: i.productId, packLabel: i.packLabel, qty: i.qty + 1 }))}>+</button>
              </div>
              <span className="text-sm font-medium">{rupees(i.price * i.qty)}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
  const summary = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">Subtotal</span>
        <span className="font-serif text-2xl">{rupees(subtotal)}</span>
      </div>
      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted">Inc. all taxes. Delivery and coupons at checkout.</p>
      <Link href="/checkout" onClick={onNavigate} className="btn-primary mt-4 w-full">Checkout</Link>
    </>
  );

  // Drawer: items scroll, the subtotal and Checkout button stay pinned to the bottom.
  if (onNavigate) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6" data-lenis-prevent>{list}</div>
        <div className="shrink-0 border-t border-line bg-cream px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-12px_24px_-16px_rgba(0,0,0,0.25)]">{summary}</div>
      </div>
    );
  }
  return (
    <>
      {list}
      <div className="mt-4 border-t border-line pt-5">{summary}</div>
    </>
  );
}
