"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { AreaChart, Card, ColumnChart, Donut, HBars, Kpi } from "@/components/charts";
import Icon from "@/components/Icon";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { api, rupees } from "@/lib/api";

// Fixed sample data, shown (and labelled "Sample data") until the shop has real orders.
const SAMPLE_REV = [4200, 5100, 3900, 6200, 5800, 7400, 6900, 8100, 7200, 9300, 8800, 10400, 9700, 11800];
const SAMPLE = {
  status: { placed: 14, packed: 9, shipped: 18, delivered: 52, cancelled: 4 },
  categories: [["Oils", 38], ["Churna", 31], ["Tablets", 16], ["Raw Herbs", 9], ["Daily Care", 6]] as [string, number][],
  weekday: [["Mon", 18], ["Tue", 22], ["Wed", 19], ["Thu", 25], ["Fri", 31], ["Sat", 42], ["Sun", 36]] as [string, number][],
  top: [["Bhringraj Hair Oil", 84, 28560], ["Ashwagandha Churna", 71, 18460], ["Triphala Churna", 63, 11340], ["Brahmi Oil", 49, 15680], ["Giloy Tablets", 38, 8360]] as [string, number, number][],
  recent: [["GP-1042", "Aarav Sharma", 1240, "placed"], ["GP-1041", "Meera Iyer", 680, "packed"], ["GP-1040", "Rohan Gupta", 2150, "shipped"], ["GP-1039", "Isha Verma", 520, "delivered"], ["GP-1038", "Kabir Singh", 940, "delivered"]] as [string, string, number, string][],
};
const STATUS_COLORS: Record<string, string> = { placed: "#B8975A", packed: "#2F5D43", shipped: "#1F3D2B", delivered: "#8DAA91", cancelled: "#C8232C", refunded: "#6B7A6E", pending_payment: "#CFC8B3" };
const tone = (s: string) => (["cancelled", "refunded"].includes(s) ? "red" : s === "delivered" ? "green" : s === "pending_payment" ? "muted" : "gold") as "red" | "green" | "muted" | "gold";
const pct = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);
const fmtDay = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function Dashboard() {
  const { token, can, user } = useAuth();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (token && can("dashboard")) api("/admin/dashboard", { token }).then(setD).catch((e) => setErr(e.message)); }, [token, can]);
  if (!can("dashboard")) return <PageHeader title="Welcome" description="Pick a module from the left to get started." />;
  if (err) return <Notice tone="red">{err}</Notice>;
  if (!d) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-surface-2" />)}</div>;

  const realRev = d.chart.reduce((n: number, c: any) => n + c.revenue, 0) > 0;
  const chart = d.chart.map((c: any, i: number) => ({ label: fmtDay(c.date), value: realRev ? c.revenue : SAMPLE_REV[i], sub: realRev ? `${c.orders} orders` : `${Math.round(SAMPLE_REV[i] / 520)} orders` }));
  const hasOrders = Object.values<number>(d.statusCounts ?? {}).reduce((n, v) => n + v, 0) > 0;
  const status = Object.entries<number>(hasOrders ? d.statusCounts : SAMPLE.status).map(([k, v]) => ({ label: k.replace("_", " "), value: v, color: STATUS_COLORS[k] }));
  const top = d.topProducts.length ? d.topProducts.map((p: any) => ({ label: p.name, value: p.revenue, sub: `${p.qty} sold` })) : SAMPLE.top.map(([label, qty, value]) => ({ label, value, sub: `${qty} sold` }));
  const recent = d.recent?.length ? d.recent.map((o: any) => [o.number, o.address?.name ?? "Customer", o.total, o.status]) : SAMPLE.recent;
  const rev30 = realRev ? d.last30.revenue : SAMPLE_REV.reduce((a, b) => a + b, 0);
  const ord30 = realRev ? d.last30.orders : 63;
  const hr = new Date().getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader title={`${greet}${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`} description="Here is how the store is doing.">
        <Link href="/orders" className="btn btn-secondary"><Icon name="orders" size={16} /> View orders</Link>
        <Link href="/products" className="btn btn-primary"><Icon name="plus" size={16} /> Add product</Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue (30 days)" value={rupees(rev30)} delta={realRev ? pct(d.last30.revenue, d.prev30.revenue) : 12.4} icon="rupee" sample={!realRev} hint="vs previous 30 days" />
        <Kpi label="Orders (30 days)" value={ord30} delta={realRev ? pct(d.last30.orders, d.prev30.orders) : 8.1} icon="orders" sample={!realRev} hint="vs previous 30 days" />
        <Kpi label="Customers" value={d.customers || 128} delta={d.customers ? null : 5.6} icon="customers" sample={!d.customers} hint="registered accounts" />
        <Kpi label="Orders to pack" value={d.toPack} icon="truck" hint={`${rupees(d.today.revenue)} sold today`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Revenue" subtitle="Last 14 days" sample={!realRev}><AreaChart data={chart} format={rupees} /></Card>
        <Card title="Orders by status" subtitle="All time" sample={!hasOrders}><Donut data={status} centerLabel="orders" /></Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Top products" subtitle="By revenue, last 30 days" sample={!d.topProducts.length}><HBars data={top} format={rupees} /></Card>
        <Card title="Sales by category" subtitle="Share of revenue" sample><Donut data={SAMPLE.categories.map(([label, value]) => ({ label, value }))} centerLabel="% share" /></Card>
        <Card title="Orders by weekday" subtitle="Busiest days" sample><ColumnChart data={SAMPLE.weekday.map(([label, value]) => ({ label, value }))} /></Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Recent orders" sample={!d.recent?.length} right={<Link href="/orders" className="text-xs font-medium text-green underline underline-offset-4">View all</Link>}>
          <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted"><th className="pb-2 font-semibold">Order</th><th className="pb-2 font-semibold">Customer</th><th className="pb-2 font-semibold">Total</th><th className="pb-2 font-semibold">Status</th></tr></thead>
            <tbody className="divide-y divide-line">{recent.map(([n, name, total, st]: [string, string, number, string]) => <tr key={n}><td className="py-2.5 font-medium">{n}</td><td className="py-2.5">{name}</td><td className="py-2.5">{rupees(total)}</td><td className="py-2.5"><Badge tone={tone(st)}>{st.replace("_", " ")}</Badge></td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card title="Low stock" subtitle="Needs restocking" right={<Link href="/inventory" className="text-xs font-medium text-green underline underline-offset-4">Manage</Link>}>
          {d.lowStock.length === 0 ? <p className="flex items-center gap-2 text-sm text-muted"><Icon name="check" size={16} className="text-green" /> All products are well stocked.</p> : (
            <ul className="divide-y divide-line">{d.lowStock.slice(0, 6).map((p: any, i: number) => <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="flex items-center gap-2"><Icon name="alert" size={15} className="text-logo-red" />{p.name} <span className="text-muted">({p.packLabel})</span></span><b className="text-logo-red">{p.stock} left</b></li>)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}
