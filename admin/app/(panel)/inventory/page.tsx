"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Modal, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";

export default function InventoryPage() {
  const { token } = useAuth();
  const [data, setData] = useState<{ threshold: number; items: any[] } | null>(null);
  const [low, setLow] = useState(false);
  const [adj, setAdj] = useState<any>(null);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("stock in");
  const [moves, setMoves] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api(`/admin/inventory${low ? "?low=true" : ""}`, { token }).then(setData).catch((e) => setErr(e.message)), [token, low]);
  useEffect(() => { if (token) load(); }, [token, load]);
  return (
    <>
      <PageHeader title="Inventory" label="Stock">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} />Low stock only{data && ` (≤ ${data.threshold})`}</label>
        <button className="btn btn-secondary" onClick={() => api("/admin/inventory/movements", { token }).then(setMoves)}>Movement log</button>
      </PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      {!data ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Product", "Pack", "SKU", "Stock", ""]} empty={data.items.length === 0}>
          {data.items.map((r, i) => (
            <tr key={i}><td className="td font-medium">{r.name}</td><td className="td">{r.packLabel}</td><td className="td text-muted">{r.sku ?? "—"}</td>
              <td className="td">{r.stock} {r.low && <Badge tone="red">Low</Badge>}</td>
              <td className="td text-right"><button className="btn btn-secondary btn-sm" onClick={() => { setAdj(r); setDelta(""); setErr(""); }}>Adjust</button></td></tr>
          ))}
        </Table>
      )}
      {adj && (
        <Modal title={`${adj.name} (${adj.packLabel})`} onClose={() => setAdj(null)}>
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); try { await api("/admin/inventory/adjust", { body: { productId: adj.productId, packLabel: adj.packLabel, delta: Number(delta), reason }, token }); setAdj(null); load(); } catch (x) { setErr((x as Error).message); } }}>
            <p className="text-sm text-muted">Current stock: {adj.stock}. Use a negative number for stock out.</p>
            <div><label className="label" htmlFor="d">Change</label><input id="d" className="input" type="number" required value={delta} onChange={(e) => setDelta(e.target.value)} /></div>
            <div><label className="label" htmlFor="r">Reason</label><select id="r" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{["stock in", "stock out", "damaged", "correction"].map((x) => <option key={x}>{x}</option>)}</select></div>
            <button className="btn btn-primary">Save</button>{err && <Notice tone="red">{err}</Notice>}
          </form>
        </Modal>
      )}
      {moves && (
        <Modal title="Stock movements" onClose={() => setMoves(null)} wide>
          <ul className="divide-y divide-line text-sm">{moves.map((m) => <li key={m._id} className="flex justify-between py-2"><span>{m.product?.name} ({m.packLabel}) · {m.reason}</span><span><b className={m.delta > 0 ? "text-green-hover" : "text-logo-red"}>{m.delta > 0 ? "+" : ""}{m.delta}</b> <span className="text-xs text-muted">{fmtDate(m.createdAt)}</span></span></li>)}</ul>
        </Modal>
      )}
    </>
  );
}
