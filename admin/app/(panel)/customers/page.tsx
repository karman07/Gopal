"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Modal, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate, imgUrl, rupees } from "@/lib/api";

function Avatar({ u, size = 40 }: { u: any; size?: number }) {
  const src = imgUrl(u?.avatar);
  const ini = (u?.name || u?.phone || "?").trim().slice(0, 1).toUpperCase();
  return src ? <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full border border-line object-cover" style={{ width: size, height: size }} /> : <span className="grid shrink-0 place-items-center rounded-full bg-green text-cream" style={{ width: size, height: size }}>{ini}</span>;
}
const Verified = ({ u }: { u: any }) => <Badge tone={u?.phoneVerified === false ? "red" : "green"}>{u?.phoneVerified === false ? "Not verified" : "Verified"}</Badge>;

export default function CustomersPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (token) api(`/admin/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`, { token }).then(setRows).catch((e) => setErr(e.message)); }, [token, q]);
  return (
    <>
      <PageHeader title="Customers" label="People"><input className="input !w-56" placeholder="Search name or phone" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} /></PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      {!rows ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Customer", "Phone", "Verified", "Orders", "Spent", "Joined", ""]} empty={rows.length === 0}>
          {rows.map((c) => (
            <tr key={c._id}>
              <td className="td"><div className="flex items-center gap-3"><Avatar u={c} /><div className="min-w-0 font-medium">{c.name || "—"}<span className="block truncate text-xs font-normal text-muted">{c.email}</span></div></div></td>
              <td className="td">{c.phone}</td><td className="td"><Verified u={c} /></td><td className="td">{c.orders}</td><td className="td">{rupees(c.spent)}</td>
              <td className="td text-muted">{fmtDate(c.createdAt)}</td>
              <td className="td text-right"><button className="btn btn-secondary btn-sm" onClick={() => api(`/admin/customers/${c._id}`, { token }).then(setSel)}>History</button></td>
            </tr>
          ))}
        </Table>
      )}
      {sel && (
        <Modal title={sel.user?.name || sel.user?.phone || "Customer"} onClose={() => setSel(null)} wide>
          <div className="mb-5 flex flex-wrap items-center gap-4">
            <Avatar u={sel.user} size={72} />
            <div className="min-w-0 text-sm"><p className="font-medium">{sel.user?.name || "No name yet"}</p><p className="text-muted">{sel.user?.phone}{sel.user?.email ? ` · ${sel.user.email}` : ""}</p><div className="mt-1"><Verified u={sel.user} /></div></div>
          </div>
          <h3 className="mb-2 text-base">Addresses</h3>
          {(sel.user?.addresses ?? []).length === 0 ? <p className="mb-5 text-sm text-muted">No saved address.</p> : (
            <ul className="mb-5 grid gap-3 sm:grid-cols-2">{sel.user.addresses.map((a: any, i: number) => <li key={i} className="rounded-xl border border-line p-3 text-sm"><b>{a.name}</b> {a.label && <Badge tone="muted">{a.label}</Badge>}<br />{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}{a.country ? `, ${a.country}` : ""}<br /><span className="text-muted">{a.phoneCode ?? ""} {a.phone}</span></li>)}</ul>
          )}
          <h3 className="mb-2 text-base">Orders</h3>
          {sel.orders.length === 0 ? <p className="text-sm text-muted">No orders yet.</p> : (
            <ul className="divide-y divide-line text-sm">{sel.orders.map((o: any) => <li key={o._id} className="flex items-center justify-between py-2"><span>{o.number} · {fmtDate(o.createdAt)}</span><span className="flex items-center gap-2">{rupees(o.total)} <Badge tone="gold">{o.status.replace("_", " ")}</Badge></span></li>)}</ul>
          )}
        </Modal>
      )}
    </>
  );
}
