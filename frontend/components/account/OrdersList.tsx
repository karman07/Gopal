"use client";

import { useEffect, useState } from "react";
import EmptyState from "@/components/EmptyState";
import { rupees } from "@/lib/types";
import { api } from "@/lib/client";

interface Order { _id: string; number: string; status: string; total: number; createdAt: string; tracking?: { carrier?: string; number?: string }; items: { name: string; packLabel: string; qty: number }[] }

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
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-serif text-xl">{o.number}</span>
            <span className="rounded-full bg-green px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">{o.status.replace("_", " ")}</span>
          </div>
          <p className="mt-1 text-xs text-muted">{new Date(o.createdAt).toLocaleDateString("en-IN")} · {rupees(o.total)}</p>
          <p className="mt-3 text-sm font-light">{o.items.map((i) => `${i.name} (${i.packLabel}) × ${i.qty}`).join(", ")}</p>
          {o.tracking?.number && <p className="mt-2 text-xs text-muted">Tracking: {o.tracking.carrier} {o.tracking.number}</p>}
          {["pending_payment", "placed"].includes(o.status) && (
            <button className="mt-3 text-xs underline" onClick={async () => { if (confirm("Cancel this order?")) { await api(`/orders/${o._id}/cancel`, { method: "POST", body: {}, token }).catch(() => undefined); load(); } }}>Cancel order</button>
          )}
        </li>
      ))}
    </ul>
  );
}
