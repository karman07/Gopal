"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SignInGate from "@/components/account/SignInGate";
import { rupees } from "@/lib/types";
import { api } from "@/lib/client";
import { track } from "@/lib/track";

interface Order { number: string; status: string; total: number; paymentMode: string; payment: { status: string }; items: { name: string; packLabel: string; qty: number }[] }

function Inner({ id, token }: { id: string; token: string }) {
  const [o, setO] = useState<Order | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    // returning from the payment page: confirm with the gateway first, so the status is current
    api<Order>(`/orders/${id}/verify-payment`, { token, body: {} }).catch(() => null)
      .then(() => api<Order>(`/orders/${id}`, { token }))
      .then((r) => { setO(r); if (r.payment?.status === "paid") track({ type: "event", name: "order_paid" }); })
      .catch((e) => setErr((e as Error).message));
  }, [id, token]);
  if (err) return <p className="py-10 text-center text-logo-red">{err}</p>;
  if (!o) return <div className="h-60 animate-pulse rounded-2xl bg-surface" />;
  const paid = o.payment.status === "paid";
  return (
    <div className="text-center">
      <span className="eyebrow mb-3">{paid ? "Payment received" : "Payment pending"}</span>
      <h1 className="heading-xl">Thank you</h1>
      <p className="mt-4 text-sm text-muted">Order <b className="text-green">{o.number}</b> · {rupees(o.total)}</p>
      <ul className="card mx-auto mt-8 max-w-sm divide-y divide-line px-5 text-left text-sm">
        {o.items.map((i, k) => <li key={k} className="flex justify-between py-3"><span>{i.name} ({i.packLabel})</span><span>× {i.qty}</span></li>)}
      </ul>
      {!paid && <p className="mt-6 text-sm text-muted">We have not received your payment yet. If you have already paid, this page will update shortly; otherwise please place the order again.</p>}
      {paid && <p className="mt-6 text-sm text-muted">A receipt has been emailed to you.</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/orders" className="btn-secondary">My orders</Link>
        <Link href="/products" className="btn-secondary">Keep shopping</Link>
      </div>
    </div>
  );
}

export default function OrderSuccess({ id }: { id: string }) {
  return <SignInGate>{({ token }) => <Inner id={id} token={token} />}</SignInGate>;
}
