"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Badge, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";

export default function AuditPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (token) api("/admin/audit", { token }).then(setRows).catch((e) => setErr(e.message)); }, [token]);
  return (
    <>
      <PageHeader title="Audit log" label="Security" />
      {err && <Notice tone="red">{err}</Notice>}
      {!rows ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["When", "Who", "Action", "Result"]} empty={rows.length === 0}>
          {rows.map((r) => <tr key={r._id}><td className="td text-muted">{fmtDate(r.createdAt)}</td><td className="td">{r.email ?? "—"}</td><td className="td"><b>{r.method}</b> {r.path}</td><td className="td"><Badge tone={r.status < 400 ? "green" : "red"}>{r.status}</Badge></td></tr>)}
        </Table>
      )}
    </>
  );
}
