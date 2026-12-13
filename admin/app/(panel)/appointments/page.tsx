"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Icon from "@/components/Icon";
import { Badge, Modal, Notice, PageHeader, Table } from "@/components/ui";
import { api, fmtDate } from "@/lib/api";

const STATUSES = ["all", "new", "confirmed", "completed", "cancelled"] as const;
const tone = (s: string) => (s === "cancelled" ? "red" : s === "completed" ? "muted" : s === "confirmed" ? "green" : "gold") as "red" | "muted" | "green" | "gold";
const MODE: Record<string, string> = { phone: "Phone call", video: "Video call", whatsapp: "WhatsApp", clinic: "Clinic visit" };
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function Page() {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams(); if (status !== "all") p.set("status", status); if (q) p.set("q", q);
      setRows(await api(`/admin/appointments?${p}`, { token })); setError("");
    } catch (e) { setError((e as Error).message); setRows([]); }
  }, [token, status, q]);
  useEffect(() => { if (token) load(); }, [token, load]);

  async function update(id: string, body: Record<string, unknown>) {
    setBusy(true);
    try { const r = await api(`/admin/appointments/${id}`, { method: "PATCH", body, token }); setOpen(r); load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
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
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={`rounded-full border px-4 py-1.5 text-xs capitalize ${status === s ? "border-green bg-green text-white" : "border-line bg-white"}`}>{s}</button>)}
      </div>
      {error && !open && <Notice tone="red">{error}</Notice>}
      {rows === null ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={["Ref", "Patient", "When", "Mode", "Concern", "Status", ""]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r._id} className="cursor-pointer hover:bg-surface" onClick={() => { setOpen(r); setNote(r.adminNote ?? ""); }}>
              <td className="td font-mono text-xs">{r.ref}</td>
              <td className="td"><span className="block font-medium">{r.name}</span><span className="text-xs text-muted">{r.phone}</span></td>
              <td className="td whitespace-nowrap">{day(r.date)}<span className="block text-xs text-muted">{r.slot}</span></td>
              <td className="td">{MODE[r.mode]}</td>
              <td className="td">{r.concern}</td>
              <td className="td"><Badge tone={tone(r.status)}>{r.status}</Badge></td>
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
              <a className="btn btn-secondary" href={`https://wa.me/${open.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`} target="_blank" rel="noreferrer">WhatsApp</a>
              <button disabled={busy} className="ml-auto text-xs text-logo-red underline" onClick={() => remove(open._id)}>Delete</button>
            </div>
            {error && <div className="sm:col-span-2"><Notice tone="red">{error}</Notice></div>}
          </div>
        </Modal>
      )}
    </>
  );
}
