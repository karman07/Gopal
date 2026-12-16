"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { AssistantPanel } from "@/components/AdminAssistant";
import { AreaChart, Card, ColumnChart, Donut, HBars, Kpi } from "@/components/charts";
import { Notice, PageHeader } from "@/components/ui";
import { api, fmtDate, rupees } from "@/lib/api";

const RANGES = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"]] as const;
const TABS = [["traffic", "Website traffic"], ["chat", "Chat questions"], ["ai", "AI usage & cost"], ["ask", "Ask assistant"]] as const;

type Tab = (typeof TABS)[number][0];

export default function Page() {
  const { token } = useAuth();
  const [days, setDays] = useState<number>(30);
  const [tab, setTab] = useState<Tab>("traffic");
  const [ov, setOv] = useState<any>(null);
  const [chat, setChat] = useState<any>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    if (!token) return;
    setErr("");
    Promise.all([api(`/admin/analytics/overview?days=${days}`, { token }), api(`/admin/analytics/chat?days=${days}`, { token })])
      .then(([o, c]) => { setOv(o); setChat(c); })
      .catch((e) => setErr(e.message));
  }, [token, days]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 60_000); return () => clearInterval(t); }, [load]);

  const t = ov?.totals;
  return (
    <>
      <PageHeader title="Analytics" description="Your own website analytics: visitors, behaviour and what customers ask the chat assistant. No cookies, no IP addresses stored.">
        <div className="flex gap-1 rounded-full border border-line bg-white p-1">
          {RANGES.map(([d, l]) => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={`rounded-full px-3 py-1.5 text-xs ${days === d ? "bg-green text-white" : ""}`}>{l}</button>)}
        </div>
      </PageHeader>
      {err && <Notice tone="red">{err}</Notice>}
      <div className="mb-5 flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-full px-4 py-1.5 text-sm ${tab === k ? "bg-gold text-white" : "bg-surface"}`}>{l}</button>)}
      </div>

      {tab === "traffic" && (!ov ? <div className="h-64 animate-pulse rounded-2xl bg-surface" /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Visitors" value={t.visitors} icon="customers" hint={`${t.newVisitors} new · ${t.returningVisitors} returning`} />
            <Kpi label="Page views" value={t.pageviews} icon="reports" hint={`${t.pagesPerSession} pages / session`} />
            <Kpi label="Sessions" value={t.sessions} icon="calendar" hint={`${t.signedInVisitors} signed-in visitors`} />
            <Kpi label="On the site now" value={t.liveNow} icon="dashboard" hint="active in the last 5 minutes" />
          </div>
          {t.pageviews === 0 && <Notice>No visits recorded yet. Tracking starts as soon as people open the storefront (localhost:3000), so browse it once and refresh.</Notice>}
          <Card title="Visitors per day" subtitle={`Last ${ov.days} days`}>
            <AreaChart data={ov.series.map((d: any) => ({ label: d.date.slice(5), value: d.visitors, sub: `${d.views} page views` }))} />
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Visitor journey" subtitle="Where people drop off">
              <HBars data={ov.funnel.map((f: any) => ({ label: f.label, value: f.value }))} />
              <p className="mt-3 text-xs text-muted">Orders in this period (all channels, incl. ones before tracking began): {ov.orders.orders} · Revenue {rupees(ov.orders.revenue)}</p>
            </Card>
            <Card title="Top pages"><HBars data={ov.topPages} /></Card>
            <Card title="Where visitors come from" subtitle="External sites only"><HBars data={ov.referrers.length ? ov.referrers : [{ label: "Direct / none yet", value: t.pageviews }]} /></Card>
            <Card title="Key actions" subtitle="What visitors did">{ov.actions?.length ? <HBars data={ov.actions.map((a: any) => ({ label: String(a.label).replace(/_/g, " "), value: a.value }))} /> : <p className="text-sm text-muted">Nothing recorded yet.</p>}</Card>
            <Card title="Devices"><Donut data={ov.devices} centerLabel="views" /></Card>
            <Card title="Browsers"><HBars data={ov.browsers} /></Card>
            <Card title="Site searches" subtitle="What people type in the search box">
              {ov.searches.length === 0 ? <p className="text-sm text-muted">No searches yet.</p> : (
                <ul className="divide-y divide-line text-sm">{ov.searches.map((s: any) => <li key={s.term} className="flex justify-between py-2"><span>{s.term}</span><span className="text-muted">{s.count}{s.noResults ? <b className="ml-2 text-logo-red">{s.noResults} no results</b> : null}</span></li>)}</ul>
              )}
            </Card>
          </div>
        </div>
      ))}

      {tab === "chat" && (!chat ? <div className="h-64 animate-pulse rounded-2xl bg-surface" /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Questions asked" value={chat.total} icon="reviews" hint={`${chat.uniqueAskers} people`} />
            <Kpi label="Couldn’t answer" value={chat.unanswered} icon="audit" hint="nothing matched the catalogue" />
            <Kpi label="Health questions" value={chat.medical} icon="concerns" hint="got the safety disclaimer" />
            <Kpi label="Top topic" value={chat.topics[0]?.label ?? "—"} icon="reports" hint={chat.topics[0] ? `${chat.topics[0].value} questions` : "no data yet"} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="What customers ask about" subtitle="Questions grouped by topic">{chat.topics.length ? <HBars data={chat.topics} /> : <p className="text-sm text-muted">No questions yet.</p>}</Card>
            <Card title="Most used words">{chat.keywords.length ? <div className="flex flex-wrap gap-2">{chat.keywords.map((k: any) => <span key={k.label} className="rounded-full bg-surface px-3 py-1 text-sm" style={{ fontSize: `${Math.min(12 + k.value * 1.5, 22)}px` }}>{k.label} <span className="text-xs text-muted">{k.value}</span></span>)}</div> : <p className="text-sm text-muted">No data yet.</p>}</Card>
            <Card title="Repeated questions">{chat.repeatedQuestions.length ? <ul className="divide-y divide-line text-sm">{chat.repeatedQuestions.map((q: any) => <li key={q.question} className="flex justify-between gap-3 py-2"><span>{q.question}</span><b>{q.count}×</b></li>)}</ul> : <p className="text-sm text-muted">Nothing yet.</p>}</Card>
            <Card title="Unanswered — add these to the catalogue?" subtitle="Questions the assistant couldn’t match">{chat.unansweredSamples.length ? <ul className="divide-y divide-line text-sm">{chat.unansweredSamples.map((q: any, i: number) => <li key={i} className="py-2">{q.question}</li>)}</ul> : <p className="text-sm text-muted">All questions got a catalogue match.</p>}</Card>
          </div>
          <Card title="Recent conversations">
            {chat.recent.length === 0 ? <p className="text-sm text-muted">No chats yet.</p> : (
              <ul className="divide-y divide-line">{chat.recent.map((r: any, i: number) => (
                <li key={i} className="py-3 text-sm">
                  <p><b>Q:</b> {r.question} <span className="ml-2 text-xs text-muted">{fmtDate(r.createdAt)}{r.topics?.length ? ` · ${r.topics.join(", ")}` : ""}{r.answered === false ? " · unanswered" : ""}</span></p>
                  <p className="mt-1 line-clamp-2 whitespace-pre-line text-muted">{r.reply}</p>
                </li>
              ))}</ul>
            )}
          </Card>
        </div>
      ))}

      {tab === "ai" && <AiUsage token={token} days={days} />}
      {tab === "ask" && <div className="card h-[70vh] max-w-3xl overflow-hidden p-0"><AssistantPanel days={days} className="h-full" /></div>}
    </>
  );
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: n > 0 && n < 1 ? 4 : 2, maximumFractionDigits: n > 0 && n < 1 ? 4 : 2 })}`;
const usd = (n: number) => `$${n.toFixed(n > 0 && n < 1 ? 5 : 2)}`;
const num = (n: number) => n.toLocaleString("en-IN");
const KIND: Record<string, string> = { customer_chat: "Customer chat assistant", admin_assistant: "Admin business assistant" };

/** Token use and cost, priced from the counts the AI provider reports for every call. */
function AiUsage({ token, days }: { token: string | null; days: number }) {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    api(`/admin/analytics/ai?days=${days}`, { token })
      .then((r) => {
        setD(r); setErr("");
        setF((x: any) => x ?? { chatPerHour: r.limits.chatPerHour, chatPerDay: r.limits.chatPerDay, usdToInr: r.usdToInr, input: r.price.input, output: r.price.output });
      })
      .catch((e) => setErr(e.message));
  }, [token, days]);
  // live: refreshes every 15 seconds
  useEffect(() => { load(); const t = setInterval(load, 15_000); return () => clearInterval(t); }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setErr("");
    try {
      await api("/admin/analytics/ai-settings", { method: "PUT", token, body: { chatPerHour: +f.chatPerHour, chatPerDay: +f.chatPerDay, usdToInr: +f.usdToInr, model: d.model, input: +f.input, output: +f.output } });
      setMsg("Saved. New limits and rates apply immediately."); load();
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }

  if (err && !d) return <Notice tone="red">{err}</Notice>;
  if (!d || !f) return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  const p = d.period;
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="label">Model in use</p>
          <p className="font-mono text-lg text-green">{d.model}</p>
          <p className="text-xs text-muted">Rates: {usd(d.price.input)} per 1M input tokens · {usd(d.price.output)} per 1M output tokens · ₹{d.usdToInr} per US$1 {!d.priceKnown && <b className="text-logo-red">(no rate saved for this model, so the default is used. Set it below.)</b>}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${d.keySaved ? "bg-green/10 text-green" : "bg-logo-red/10 text-logo-red"}`}>{d.keySaved ? "AI key saved" : "No AI key: replies use simple search and cost nothing"}</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Cost today" value={inr(d.today.cost.inr)} icon="coupons" hint={`${usd(d.today.cost.usd)} · ${num(d.today.calls)} calls · ${num(d.today.total)} tokens`} />
        <Kpi label="Cost this month" value={inr(d.month.cost.inr)} icon="reports" hint={`projected ${inr(d.month.projected.inr)} by month end`} />
        <Kpi label={`Cost, last ${d.days} day${d.days > 1 ? "s" : ""}`} value={inr(p.cost.inr)} icon="orders" hint={`${usd(p.cost.usd)} · ${num(p.calls)} calls`} />
        <Kpi label="Average per reply" value={inr(p.avgPerCallInr)} icon="dashboard" hint={p.calls ? `${num(Math.round(p.total / p.calls))} tokens per call` : "no calls yet"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Tokens" subtitle={`Last ${d.days} day${d.days > 1 ? "s" : ""}`}>
          <HBars data={[{ label: "Input (prompt) tokens", value: p.prompt }, { label: "Output tokens", value: p.output - p.thinking }, { label: "Thinking tokens (billed as output)", value: p.thinking }]} format={num} />
          <p className="mt-3 text-sm">Total <b>{num(p.total)}</b> tokens</p>
        </Card>
        <Card title="Cost per day" subtitle="In rupees"><ColumnChart data={d.series.map((x: any) => ({ label: x.date.slice(5), value: x.costInr }))} /></Card>
        <Card title="By feature">
          {d.byKind.length === 0 ? <p className="text-sm text-muted">No AI calls yet.</p> : (
            <ul className="divide-y divide-line text-sm">{d.byKind.map((k: any) => <li key={k.kind} className="flex justify-between gap-3 py-2"><span>{KIND[k.kind] ?? k.kind}<span className="block text-xs text-muted">{num(k.calls)} calls · {num(k.tokens)} tokens</span></span><b>{inr(k.cost.inr)}</b></li>)}</ul>
          )}
        </Card>
        <Card title="Heaviest customers" subtitle="Who uses the chat most">
          {d.topUsers.length === 0 ? <p className="text-sm text-muted">No customer usage yet.</p> : (
            <ul className="divide-y divide-line text-sm">{d.topUsers.map((u: any, i: number) => <li key={i} className="flex justify-between gap-3 py-2"><span>{u.name}<span className="block text-xs text-muted">{num(u.calls)} calls · {num(u.tokens)} tokens</span></span><b>{inr(u.cost.inr)}</b></li>)}</ul>
          )}
        </Card>
      </div>

      <form onSubmit={save} className="card max-w-3xl space-y-4 p-5">
        <div>
          <h2 className="font-serif text-xl">Limits and rates</h2>
          <p className="text-sm text-muted">Each signed-in customer can send this many chat messages. The counts are rolling, so the limit frees up gradually. Use 0 for no limit.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label" htmlFor="l-h">Messages per hour</label><input id="l-h" type="number" min={0} className="input" value={f.chatPerHour} onChange={(e) => setF({ ...f, chatPerHour: e.target.value })} /></div>
          <div><label className="label" htmlFor="l-d">Messages per day</label><input id="l-d" type="number" min={0} className="input" value={f.chatPerDay} onChange={(e) => setF({ ...f, chatPerDay: e.target.value })} /></div>
          <div><label className="label" htmlFor="l-fx">Rupees per US$1</label><input id="l-fx" type="number" min={1} step="0.01" className="input" value={f.usdToInr} onChange={(e) => setF({ ...f, usdToInr: e.target.value })} /></div>
          <div><label className="label" htmlFor="r-in">US$ per 1M input tokens</label><input id="r-in" type="number" min={0} step="0.01" className="input" value={f.input} onChange={(e) => setF({ ...f, input: e.target.value })} /></div>
          <div><label className="label" htmlFor="r-out">US$ per 1M output tokens</label><input id="r-out" type="number" min={0} step="0.01" className="input" value={f.output} onChange={(e) => setF({ ...f, output: e.target.value })} /></div>
        </div>
        <p className="text-xs text-muted">Costs are calculated from the token counts the provider returns for each call, multiplied by these rates. Check the provider&apos;s current price list and update the rates here if they change.</p>
        <div className="flex items-center gap-3">
          <button disabled={busy} className="btn btn-primary">{busy ? "Saving…" : "Save"}</button>
          {msg && <span className="text-sm text-green">{msg}</span>}
          {err && <span className="text-sm text-logo-red">{err}</span>}
        </div>
      </form>
    </div>
  );
}
