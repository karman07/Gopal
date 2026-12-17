"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EmptyState from "@/components/EmptyState";
import ProductImage from "@/components/shop/ProductImage";
import { rupees } from "@/lib/types";
import { api } from "@/lib/client";

interface Order {
  _id: string; number: string; status: string; total: number; createdAt: string; coupon?: string; discount?: number;
  payment?: { status?: string };
  tracking?: { carrier?: string; number?: string };
  items: { name: string; packLabel: string; qty: number; image?: string; price?: number }[];
}

const STEPS = ["placed", "packed", "shipped", "delivered"];
const label = (s: string) => ({ pending_payment: "Awaiting payment", placed: "Order placed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" })[s] ?? s;
const tone = (s: string) => (["cancelled", "refunded"].includes(s) ? "bg-logo-red/10 text-logo-red" : s === "delivered" ? "bg-green/10 text-green" : "bg-gold/15 text-gold");

function Progress({ status }: { status: string }) {
  const at = STEPS.indexOf(status);
  if (at < 0) return null;
  return (
    <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s} className="text-center">
          <span className={`block h-1.5 rounded-full ${i <= at ? "bg-green" : "bg-line"}`} />
          <span className={`mt-1.5 block text-[10px] uppercase tracking-wider ${i <= at ? "text-green" : "text-muted"}`}>{label(s).replace("Order ", "")}</span>
        </li>
      ))}
    </ol>
  );
}

export default function OrdersList({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const load = () => api<Order[]>("/orders/mine", { token }).then(setOrders);
  useEffect(() => { load().catch(() => setOrders([])); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [token]);
  if (!orders) return <div className="h-60 animate-pulse rounded-2xl bg-surface" />;
  if (!orders.length) return <EmptyState kind="orders" title="No orders yet" text="When you place an order, you can follow it here from packing to delivery." cta="Start shopping" />;
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o._id} className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-serif text-xl">{o.number}</p>
              <p className="text-xs text-muted">Placed on {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${tone(o.status)}`}>{label(o.status)}</span>
          </div>

          <ul className="mt-4 divide-y divide-line">
            {o.items.map((i, k) => (
              <li key={k} className="flex items-center gap-3 py-2.5">
                <span className="size-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface"><ProductImage src={i.image} alt={i.name} className="size-full p-1" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm">{i.name}</span><span className="text-xs text-muted">{i.packLabel} × {i.qty}</span></span>
                {i.price != null && <span className="text-sm">{rupees(i.price * i.qty)}</span>}
              </li>
            ))}
          </ul>

          <Progress status={o.status} />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-sm">Total <b className="font-serif text-xl">{rupees(o.total)}</b>{o.discount ? <span className="ml-2 text-xs text-green">saved {rupees(o.discount)}{o.coupon ? ` with ${o.coupon}` : ""}</span> : null}</p>
            <div className="flex items-center gap-4">
              {o.tracking?.number && <span className="text-xs text-muted">Tracking: {o.tracking.carrier} {o.tracking.number}</span>}
              <Link href={`/order-success/${o._id}`} className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Details</Link>
              {["pending_payment", "placed"].includes(o.status) && (
                <button className="text-xs text-logo-red underline underline-offset-4" onClick={async () => { if (confirm("Cancel this order?")) { await api(`/orders/${o._id}/cancel`, { method: "POST", body: {}, token }).catch(() => undefined); load(); } }}>Cancel order</button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
