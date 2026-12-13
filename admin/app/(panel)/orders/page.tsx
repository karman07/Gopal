"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Modal, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate, rupees } from "@/lib/api";

const STATUSES = ["pending_payment", "placed", "packed", "shipped", "delivered", "cancelled", "refunded"];
const NEXT: Record<string, string> = { placed: "packed", packed: "shipped", shipped: "delivered" };
const tone = (s: string) => (["cancelled", "refunded"].includes(s) ? "red" : s === "delivered" ? "green" : s === "pending_payment" ? "muted" : "gold") as "red" | "green" | "muted" | "gold";

export default function OrdersPage() {
  const { token } = useAuth();
  const [data, setData] = useState<{ items: any[]; total: number } | null>(null);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<any>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => api(`/admin/orders?${new URLSearchParams({ ...(status && { status }), ...(q && { q }) })}`, { token }).then(setData).catch((e) => setError(e.message)), [token, status, q]);
  useEffect(() => { if (token) load(); }, [token, load]);

  return (
    <>
      <PageHeader title="Orders" label="Sales">
        <input className="input !w-48" placeholder="Order no, name or phone" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-44" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
      </PageHeader>
      {error && <Notice tone="red">{error}</Notice>}
      {!data ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Order", "Customer", "Total", "Payment", "Status", "Placed", ""]} empty={data.items.length === 0}>
          {data.items.map((o) => (
            <tr key={o._id}>
              <td className="td font-medium">{o.number}</td>
              <td className="td">{o.address?.name}<span className="block text-xs text-muted">{o.address?.phone}</span></td>
              <td className="td">{rupees(o.total)}</td>
              <td className="td"><Badge tone={o.payment?.status === "paid" ? "green" : "muted"}>{o.paymentMode !== "razorpay" ? "Email confirm" : o.payment?.status}</Badge></td>
              <td className="td"><Badge tone={tone(o.status)}>{o.status.replace("_", " ")}</Badge></td>
              <td className="td text-muted">{fmtDate(o.createdAt)}</td>
              <td className="td text-right"><button className="btn btn-secondary btn-sm" onClick={() => setSel(o)}>Open</button></td>
            </tr>
          ))}
        </Table>
      )}
      {sel && <OrderModal order={sel} onClose={() => setSel(null)} onChanged={(o) => { setSel(o); load(); }} />}
    </>
  );
}

function OrderModal({ order, onClose, onChanged }: { order: any; onClose: () => void; onChanged: (o: any) => void }) {
  const { token } = useAuth();
  const [carrier, setCarrier] = useState(order.tracking?.carrier ?? "");
  const [tracking, setTracking] = useState(order.tracking?.number ?? "");
  const [refund, setRefund] = useState(order.payment?.status === "paid");
  const [msg, setMsg] = useState<{ t: "red" | "green"; m: string } | null>(null);
  const closed = ["cancelled", "refunded"].includes(order.status);
  const run = async (fn: () => Promise<any>, ok: string) => {
    try { onChanged(await fn()); setMsg({ t: "green", m: ok }); } catch (e) { setMsg({ t: "red", m: (e as Error).message }); }
  };
  return (
    <Modal title={`Order ${order.number}`} onClose={onClose} wide>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <span className="label">Items</span>
          <ul className="divide-y divide-line text-sm">{order.items.map((i: any, k: number) => <li key={k} className="flex justify-between py-2"><span>{i.name} ({i.packLabel}) × {i.qty}</span><span>{rupees(i.price * i.qty)}</span></li>)}</ul>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span>{rupees(order.subtotal)}</div>
            {order.discount > 0 && <div className="flex justify-between"><span className="text-muted">Discount {order.coupon && `(${order.coupon})`}</span>− {rupees(order.discount)}</div>}
            <div className="flex justify-between"><span className="text-muted">Delivery</span>{rupees(order.delivery)}</div>
            <div className="flex justify-between border-t border-line pt-2 font-semibold"><span>Total</span>{rupees(order.total)}</div>
          </div>
          <span className="label mt-5">Ship to</span>
          <p className="text-sm">{order.address.name}<br />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}<br />{order.address.city}, {order.address.state} {order.address.pincode}<br />{order.address.phone} · {order.address.email}</p>
        </div>
        <div>
          <span className="label">Timeline</span>
          <ol className="mb-5 space-y-1 text-sm">{order.timeline?.map((t: any, i: number) => <li key={i}><Badge tone={tone(t.status)}>{t.status.replace("_", " ")}</Badge> <span className="text-xs text-muted">{fmtDate(t.at)} {t.note}</span></li>)}</ol>

          {!closed && NEXT[order.status] && (
            <button className="btn btn-primary" onClick={() => run(() => api(`/admin/orders/${order._id}`, { method: "PATCH", body: { status: NEXT[order.status] }, token }), `Marked ${NEXT[order.status]}`)}>Mark {NEXT[order.status]}</button>
          )}
          {!closed && order.status === "pending_payment" && order.paymentMode !== "razorpay" && (
            <button className="btn btn-primary" onClick={() => run(() => api(`/admin/orders/${order._id}`, { method: "PATCH", body: { status: "packed" }, token }), "Marked packed")}>Mark packed</button>
          )}

          {!closed && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="carrier">Carrier</label><input id="carrier" className="input" value={carrier} onChange={(e) => setCarrier(e.target.value)} /></div>
              <div><label className="label" htmlFor="trk">Tracking no.</label><input id="trk" className="input" value={tracking} onChange={(e) => setTracking(e.target.value)} /></div>
              <button className="btn btn-secondary col-span-2" onClick={() => run(() => api(`/admin/orders/${order._id}`, { method: "PATCH", body: { carrier, trackingNumber: tracking }, token }), "Tracking saved")}>Save tracking</button>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button className="btn btn-secondary" onClick={async () => { const blob = await api<Blob>(`/admin/orders/${order._id}/invoice`, { token, raw: true }); window.open(URL.createObjectURL(blob), "_blank"); }}>Invoice PDF</button>
            {!closed && order.status !== "delivered" && (
              <>
                {order.payment?.status === "paid" && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} />Refund payment</label>}
                <button className="btn btn-danger" onClick={() => confirm("Cancel this order and return stock?") && run(() => api(`/admin/orders/${order._id}/cancel`, { body: { refund }, token }), "Order cancelled")}>Cancel order</button>
              </>
            )}
          </div>
          {msg && <div className="mt-3"><Notice tone={msg.t}>{msg.m}</Notice></div>}
        </div>
      </div>
    </Modal>
  );
}
