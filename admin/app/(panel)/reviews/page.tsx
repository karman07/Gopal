"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate, imgUrl } from "@/lib/api";

export default function ReviewsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState("pending");
  const [err, setErr] = useState("");
  const load = useCallback(() => api(`/admin/reviews?status=${status}`, { token }).then(setRows).catch((e) => setErr(e.message)), [token, status]);
  useEffect(() => { if (token) load(); }, [token, load]);
  const set = (id: string, s: string) => api(`/admin/reviews/${id}`, { method: "PATCH", body: { status: s }, token }).then(load).catch((e) => setErr(e.message));
  return (
    <>
      <PageHeader title="Reviews" label="Moderation">
        <select className="input !w-40" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{["pending", "approved", "hidden"].map((s) => <option key={s}>{s}</option>)}</select>
      </PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      {!rows ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Product", "Rating", "Review", "Date", ""]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r._id}>
              <td className="td font-medium">{r.product?.name}</td><td className="td text-gold">{"★".repeat(r.rating)}</td>
              <td className="td max-w-sm">{r.text}{!!r.images?.length && <span className="mt-2 flex flex-wrap gap-1.5">{r.images.map((u: string) => <a key={u} href={imgUrl(u)} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={imgUrl(u)} alt="" className="size-12 rounded-md border border-line object-cover" /></a>)}</span>}<span className="block text-xs text-muted">{r.name}{r.verified !== false && " · verified buyer"}</span></td><td className="td text-muted">{fmtDate(r.createdAt)}</td>
              <td className="td whitespace-nowrap text-right">
                {r.status !== "approved" && <button className="btn btn-primary btn-sm" onClick={() => set(r._id, "approved")}>Approve</button>}
                {r.status !== "hidden" && <button className="btn btn-secondary btn-sm ml-2" onClick={() => set(r._id, "hidden")}>Hide</button>}
                <Badge tone="muted">{r.status}</Badge>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
