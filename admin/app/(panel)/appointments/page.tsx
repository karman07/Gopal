"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import DatePicker from "@/components/DatePicker";
import Icon from "@/components/Icon";
import { Badge, Modal, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";

const STATUSES = ["all", "new", "confirmed", "completed", "cancelled"] as const;
const tone = (s: string) => (s === "cancelled" ? "red" : s === "completed" ? "muted" : s === "confirmed" ? "green" : "gold") as "red" | "muted" | "green" | "gold";
const MODE: Record<string, string> = { phone: "Phone call", video: "Video call", clinic: "Clinic visit" };
const SLOTS = ["10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM"];
const VIEWS = [["open", "Open"], ["requests", "Reschedule requests"], ["closed", "Closed"], ["all", "All"]] as const;
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function Page() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("open");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any | null>(null);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [when, setWhen] = useState({ date: "", slot: "" });
  const [cp, setCp] = useState({ type: "percent", value: 10, minOrder: 0, validDays: 30 });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams(); if (status !== "all") p.set("status", status); if (q) p.set("q", q); if (view !== "all") p.set("view", view);
      setRows(await api(`/admin/appointments?${p}`, { token })); setError("");
    } catch (e) { setError((e as Error).message); setRows([]); }
  }, [token, status, q, view]);
  useEffect(() => { if (token) load(); }, [token, load]);

  function openRow(r: any) { setOpen(r); setNote(r.adminNote ?? ""); setLink(r.meetingLink ?? ""); setWhen({ date: r.date, slot: r.slot }); setMsg(""); setError(""); }
  async function issueCoupon(id: string) {
    setBusy(true); setMsg(""); setError("");
    try { const r = await api(`/admin/appointments/${id}/coupon`, { method: "POST", body: { ...cp, value: Number(cp.value), minOrder: Number(cp.minOrder), validDays: Number(cp.validDays) }, token }); setMsg(`Coupon ${r.code} created and emailed to the patient.`); const fresh = await api(`/admin/appointments/${id}`, { token }); setOpen(fresh); load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function update(id: string, body: Record<string, unknown>) {
    setBusy(true); setMsg(""); setError("");
    try { const r = await api(`/admin/appointments/${id}`, { method: "PATCH", body, token }); setOpen(r); setLink(r.meetingLink ?? ""); setWhen({ date: r.date, slot: r.slot }); setMsg("Saved. The patient has been emailed about any change."); load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!confirm("Delete this appointment permanently?")) return;
    await api(`/admin/appointments/${id}`, { method: "DELETE", token }); setOpen(null); load();
  }

  return (
    <>
      <PageHeader title="Appointments" description="Consultation requests from the website. Confirming or cancelling emails the patient.">
        <div className="relative">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !w-56 !pl-9" placeholder="Search name, phone, ref" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </PageHeader>
      <div className="mb-3 flex flex-wrap gap-2 border-b border-line pb-3">
        {VIEWS.map(([v, l]) => <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`rounded-full px-4 py-1.5 text-xs font-medium ${view === v ? "bg-gold text-white" : "bg-surface"}`}>{l}</button>)}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={`rounded-full border px-4 py-1.5 text-xs capitalize ${status === s ? "border-green bg-green text-white" : "border-line bg-white"}`}>{s}</button>)}
      </div>
      {error && !open && <Notice tone="red">{error}</Notice>}
      {rows === null ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Ref", "Patient", "When", "Mode", "Concern", "Status", ""]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r._id} className="cursor-pointer hover:bg-surface" onClick={() => openRow(r)}>
              <td className="td font-mono text-xs">{r.ref}</td>
              <td className="td"><span className="block font-medium">{r.name}</span><span className="text-xs text-muted">{r.phone}</span></td>
              <td className="td whitespace-nowrap">{day(r.date)}<span className="block text-xs text-muted">{r.slot}</span></td>
              <td className="td">{MODE[r.mode] ?? "Consultation"}</td>
              <td className="td">{r.concern}</td>
              <td className="td"><Badge tone={tone(r.status)}>{r.status}</Badge>{r.request?.status === "pending" && <span className="ml-1"><Badge tone="red">reschedule?</Badge></span>}{r.closed && <span className="ml-1"><Badge tone="muted">closed</Badge></span>}</td>
              <td className="td text-right"><Icon name="chevron" size={16} /></td>
            </tr>
          ))}
        </Table>
      )}
      {open && (
        <Modal title={`Appointment ${open.ref}`} onClose={() => setOpen(null)} wide>
          <div className="grid gap-4 sm:grid-cols-2">
            {([["Patient", `${open.name}${open.age ? `, ${open.age} yrs` : ""}${open.gender ? `, ${open.gender}` : ""}`], ["Phone", open.phone], ["Email", open.email], ["Mode", MODE[open.mode]], ["Date", day(open.date)], ["Time", open.slot], ["Doctor", open.doctor?.name ?? "Any"], ["Requested", fmtDate(open.createdAt)]] as [string, string][]).map(([k, v]) => <div key={k}><p className="label">{k}</p><p className="text-sm">{v}</p></div>)}
            <div className="sm:col-span-2"><p className="label">Concern</p><p className="text-sm">{open.concern || "—"}</p></div>
            {open.notes && <div className="sm:col-span-2"><p className="label">Patient notes</p><p className="whitespace-pre-wrap text-sm">{open.notes}</p></div>}
            {open.request?.status === "pending" && (
              <div className="rounded-xl border border-gold bg-gold/10 p-4 sm:col-span-2">
                <p className="text-sm font-semibold">Patient asked to reschedule to {day(open.request.date)} · {open.request.slot}</p>
                {open.request.reason && <p className="mt-1 text-sm text-muted">“{open.request.reason}”</p>}
                <div className="mt-3 flex gap-2">
                  <button disabled={busy} className="btn btn-primary" onClick={() => update(open._id, { requestDecision: "approve", adminNote: note })}>Approve &amp; move</button>
                  <button disabled={busy} className="btn btn-secondary" onClick={() => update(open._id, { requestDecision: "reject", adminNote: note })}>Decline</button>
                </div>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="label" htmlFor="a-link">Meeting link (video call / Google Meet / Zoom)</label>
              <div className="flex gap-2">
                <input id="a-link" type="url" className="input" placeholder="https://meet.google.com/…" value={link} onChange={(e) => setLink(e.target.value)} />
                <button disabled={busy || link === (open.meetingLink ?? "")} className="btn btn-secondary shrink-0" onClick={() => update(open._id, { meetingLink: link })}>Save &amp; email</button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <p className="label">Change date / time</p>
              <div className="flex flex-wrap gap-2">
                <div className="w-52"><DatePicker className="input" ariaLabel="Date" value={when.date} onChange={(v) => setWhen({ ...when, date: v })} clearable={false} /></div>
                <select className="input !w-36" aria-label="Time slot" value={when.slot} onChange={(e) => setWhen({ ...when, slot: e.target.value })}>{SLOTS.map((t) => <option key={t}>{t}</option>)}</select>
                <button disabled={busy || (when.date === open.date && when.slot === open.slot)} className="btn btn-secondary" onClick={() => update(open._id, when)}>Reschedule &amp; email</button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="a-note">Note to patient (included in the email)</label>
              <textarea id="a-note" className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Badge tone={tone(open.status)}>{open.status}</Badge>
              {open.status !== "confirmed" && <button disabled={busy} className="btn btn-primary" onClick={() => update(open._id, { status: "confirmed", adminNote: note })}>Confirm</button>}
              {open.status === "confirmed" && <button disabled={busy} className="btn btn-primary" onClick={() => update(open._id, { status: "completed", adminNote: note })}>Mark completed</button>}
              {open.status !== "cancelled" && <button disabled={busy} className="btn btn-secondary" onClick={() => update(open._id, { status: "cancelled", adminNote: note })}>Cancel</button>}
              <button disabled={busy} className="btn btn-secondary" onClick={() => update(open._id, { adminNote: note })}>Save note</button>
              <a className="btn btn-secondary" href={`tel:${open.phone}`}>Call</a>
              <a className="btn btn-secondary" href={`mailto:${open.email}?subject=${encodeURIComponent(`Your appointment ${open.ref}`)}`}>Email</a>
              <button disabled={busy} className="btn btn-secondary" onClick={() => update(open._id, { closed: !open.closed })}>{open.closed ? "Reopen inquiry" : "Close inquiry"}</button>
              <button disabled={busy} className="ml-auto text-xs text-logo-red underline" onClick={() => remove(open._id)}>Delete</button>
            </div>
            <div className="rounded-xl border border-line p-4 sm:col-span-2">
              <p className="label">Personal coupon for {open.name}</p>
              {open.coupon ? <p className="text-sm">Issued: <b className="font-mono">{open.coupon}</b> (one use, works only with {open.email})</p> : null}
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <select className="input !w-32" aria-label="Type" value={cp.type} onChange={(e) => setCp({ ...cp, type: e.target.value })}><option value="percent">% off</option><option value="flat">₹ off</option></select>
                <label className="text-xs">Value<input type="number" min={1} className="input !w-24" value={cp.value} onChange={(e) => setCp({ ...cp, value: +e.target.value })} /></label>
                <label className="text-xs">Min order ₹<input type="number" min={0} className="input !w-28" value={cp.minOrder} onChange={(e) => setCp({ ...cp, minOrder: +e.target.value })} /></label>
                <label className="text-xs">Valid days<input type="number" min={1} className="input !w-24" value={cp.validDays} onChange={(e) => setCp({ ...cp, validDays: +e.target.value })} /></label>
                <button disabled={busy} className="btn btn-primary" onClick={() => issueCoupon(open._id)}>{open.coupon ? "Issue another" : "Generate & email"}</button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <p className="label">History</p>
              <ol className="space-y-1.5 border-l border-line pl-4 text-sm">
                {(open.timeline ?? []).slice().reverse().map((t: any, i: number) => <li key={i}><b>{t.event}</b> <span className="text-xs text-muted">· {t.by} · {fmtDate(t.at)}</span>{t.note && <span className="block break-all text-xs text-muted">{t.note}</span>}</li>)}
              </ol>
            </div>
            {msg && <div className="sm:col-span-2"><Notice tone="green">{msg}</Notice></div>}
            {error && <div className="sm:col-span-2"><Notice tone="red">{error}</Notice></div>}
          </div>
        </Modal>
      )}
    </>
  );
}
