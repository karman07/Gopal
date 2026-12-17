"use client";

import { useState } from "react";
import DatePicker from "@/components/DatePicker";
import { useAuth } from "@/components/AuthProvider";
import { Notice, PageHeader, Table } from "@/components/ui";
import { api, rupees } from "@/lib/api";

export default function ReportsPage() {
  const { token } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(today);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const qs = `from=${from}T00:00:00&to=${to}T23:59:59`;
  const run = () => api(`/admin/reports/sales?${qs}`, { token }).then(setData).catch((e) => setErr(e.message));
  return (
    <>
      <PageHeader title="Reports" label="Sales">
        <div className="w-48"><DatePicker className="input" ariaLabel="From date" value={from} max={to} onChange={setFrom} clearable={false} /></div>
        <div className="w-48"><DatePicker className="input" ariaLabel="To date" value={to} min={from} onChange={setTo} clearable={false} /></div>
        <button className="btn btn-primary" onClick={run}>Run</button>
        <button className="btn btn-secondary" onClick={async () => { const b = await api<Blob>(`/admin/reports/sales?${qs}&format=csv`, { token, raw: true }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "sales-report.csv"; a.click(); }}>Export CSV</button>
      </PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div><span className="label">By day</span><Table head={["Date", "Orders", "Revenue"]} empty={data.byDay.length === 0}>{data.byDay.map((r: any) => <tr key={r.date}><td className="td">{r.date}</td><td className="td">{r.orders}</td><td className="td">{rupees(r.revenue)}</td></tr>)}</Table></div>
          <div><span className="label">By product</span><Table head={["Product", "Qty", "Revenue"]} empty={data.byProduct.length === 0}>{data.byProduct.map((r: any, i: number) => <tr key={i}><td className="td">{r.name} ({r.pack})</td><td className="td">{r.qty}</td><td className="td">{rupees(r.revenue)}</td></tr>)}</Table></div>
        </div>
      )}
      {!data && <p className="text-sm text-muted">Choose a date range and press Run. Cancelled, refunded and unpaid orders are excluded.</p>}
    </>
  );
}
