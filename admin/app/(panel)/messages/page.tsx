"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";

export default function MessagesPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState("new");
  const [err, setErr] = useState("");
  const load = useCallback(() => api(`/admin/messages?status=${status}`, { token }).then(setRows).catch((e) => setErr(e.message)), [token, status]);
  useEffect(() => { if (token) load(); }, [token, load]);
  const set = (id: string, s: string) => api(`/admin/messages/${id}`, { method: "PATCH", body: { status: s }, token }).then(load).catch((e) => setErr(e.message));
  return (
    <>
      <PageHeader title="Messages" label="Contact form">
        <select className="input !w-40" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>{["new", "replied", "archived"].map((s) => <option key={s}>{s}</option>)}</select>
      </PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      {!rows ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["From", "Message", "Received", ""]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r._id}>
              <td className="td font-medium">{r.name}<span className="block text-xs text-muted">{r.email}{r.phone ? ` · ${r.phone}` : ""}</span></td>
              <td className="td max-w-md whitespace-pre-line">{r.message}</td>
              <td className="td text-muted">{fmtDate(r.createdAt)}</td>
              <td className="td whitespace-nowrap text-right">
                <a className="btn btn-primary btn-sm" href={`mailto:${r.email}?subject=Re: your message to Gopal Ayurvedic Center`}>Reply</a>
                {r.status !== "replied" && <button className="btn btn-secondary btn-sm ml-2" onClick={() => set(r._id, "replied")}>Mark replied</button>}
                {r.status !== "archived" && <button className="btn btn-secondary btn-sm ml-2" onClick={() => set(r._id, "archived")}>Archive</button>}
                <Badge tone="muted">{r.status}</Badge>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
