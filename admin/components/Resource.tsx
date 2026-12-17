"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { useAuth } from "./AuthProvider";
import DatePicker from "./DatePicker";
import { ImageUpload, PackEditor } from "./fields";
import Icon from "./Icon";
import { IconButton, Modal, Notice, PageHeader, Table } from "./ui";

export type FieldType = "text" | "number" | "textarea" | "checkbox" | "select" | "image" | "images" | "tags" | "date" | "password" | "email" | "ref" | "multiref" | "multicheck" | "packs";
export interface Field {
  key: string; label: string; type: FieldType; required?: boolean; help?: string; full?: boolean;
  options?: { value: string; label: string }[]; refPath?: string; hideOnEdit?: boolean; rows?: number;
}
export interface Column { label: string; render: (row: any) => ReactNode }

const clean = (fields: Field[], form: Record<string, any>, editing: boolean) => {
  const out: Record<string, any> = {};
  for (const f of fields) {
    if (editing && f.hideOnEdit) continue;
    let v = form[f.key];
    if (f.type === "password" && editing && !v) continue; // keep current password
    if (v === "" || v === undefined || v === null) {
      if (f.type === "checkbox") v = false;
      else if (editing && ["image", "tags", "images"].includes(f.type)) v = f.type === "image" ? "" : []; // lets the admin clear a photo or a list
      else continue;
    }
    if (f.type === "number") v = Number(v);
    if (f.type === "date") v = new Date(v).toISOString();
    if (f.type === "tags" && typeof v === "string") v = v.split("\n").map((s: string) => s.trim()).filter(Boolean);
    out[f.key] = v;
  }
  return out;
};

const toForm = (fields: Field[], row: any | null, defaults: Record<string, any>) => {
  const f: Record<string, any> = { ...defaults };
  if (!row) return f;
  for (const fld of fields) {
    let v = row[fld.key];
    if (fld.type === "tags") v = (v ?? []).join("\n");
    if (fld.type === "date" && v) v = String(v).slice(0, 10);
    if (fld.type === "ref") v = v?._id ?? v ?? "";
    if (fld.type === "multiref") v = (v ?? []).map((x: any) => x?._id ?? x);
    if (fld.type === "password") v = "";
    if (v !== undefined) f[fld.key] = v;
  }
  return f;
};

function FieldInput({ f, value, onChange, refs }: { f: Field; value: any; onChange: (v: any) => void; refs: Record<string, any[]> }) {
  const id = `f-${f.key}`;
  switch (f.type) {
    case "textarea": return <textarea id={id} className="input" rows={f.rows ?? 3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "tags": return <textarea id={id} className="input" rows={f.rows ?? 3} placeholder="One per line" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "checkbox": return <label className="flex items-center gap-2 text-sm"><input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />{f.help ?? "Yes"}</label>;
    case "select": return <select id={id} className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
    case "ref": return <select id={id} className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)}><option value="">None</option>{(refs[f.refPath!] ?? []).map((o: any) => <option key={o._id} value={o._id}>{o.name}</option>)}</select>;
    case "multiref": return <div className="flex flex-wrap gap-2">{(refs[f.refPath!] ?? []).map((o: any) => { const on = (value ?? []).includes(o._id); return <button type="button" key={o._id} aria-pressed={on} onClick={() => onChange(on ? value.filter((x: string) => x !== o._id) : [...(value ?? []), o._id])} className={`rounded-full border px-3 py-1.5 text-xs ${on ? "border-green bg-green text-white" : "border-line bg-white"}`}>{o.name}</button>; })}</div>;
    case "multicheck": return <div className="flex flex-wrap gap-2">{f.options!.map((o) => { const on = (value ?? []).includes(o.value); return <button type="button" key={o.value} aria-pressed={on} onClick={() => onChange(on ? value.filter((x: string) => x !== o.value) : [...(value ?? []), o.value])} className={`rounded-full border px-3 py-1.5 text-xs capitalize ${on ? "border-green bg-green text-white" : "border-line bg-white"}`}>{o.label}</button>; })}</div>;
    case "image": return <ImageUpload value={value} onChange={onChange} />;
    case "images": return <ImageUpload value={value} onChange={onChange} multiple />;
    case "packs": return <PackEditor value={value ?? []} onChange={onChange} />;
    case "date": return <DatePicker id={id} className="input" ariaLabel={f.label} value={value ?? ""} onChange={onChange} required={f.required} />;
    default: return <input id={id} className="input" type={f.type} value={value ?? ""} required={f.required} autoComplete={f.type === "password" ? "new-password" : undefined} onChange={(e) => onChange(e.target.value)} />;
  }
}

export default function Resource({ title, label, path, columns, fields, defaults = {}, wide = false, listKey, noDelete = false, readOnly = false, description, canEdit, addLabel }: {
  title: string; label?: string; path: string; columns: Column[]; fields: Field[]; defaults?: Record<string, any>;
  wide?: boolean; listKey?: string; noDelete?: boolean; readOnly?: boolean; description?: string; canEdit?: (row: any) => boolean; addLabel?: string;
}) {
  const { token } = useAuth();
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<{ row: any | null } | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [refs, setRefs] = useState<Record<string, any[]>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await api(`/admin/${path}${q ? `?q=${encodeURIComponent(q)}` : ""}`, { token });
      setRows(listKey ? r[listKey] : r); setError("");
    } catch (e) { setError((e as Error).message); setRows([]); }
  }, [path, q, token, listKey]);
  useEffect(() => { if (token) load(); }, [token, load]);

  useEffect(() => {
    const paths = [...new Set(fields.filter((f) => f.refPath).map((f) => f.refPath!))];
    paths.forEach((p) => api(`/admin/${p}`, { token }).then((d) => setRefs((r) => ({ ...r, [p]: d }))).catch(() => undefined));
  }, [fields, token]);

  function open(row: any | null) { setForm(toForm(fields, row, defaults)); setEditing({ row }); setError(""); }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const body = clean(fields, form, !!editing?.row);
      if (editing?.row) await api(`/admin/${path}/${editing.row._id}`, { method: "PATCH", body, token });
      else await api(`/admin/${path}`, { body, token });
      setEditing(null); load();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  async function remove(row: any) {
    if (!confirm("Delete this item? This cannot be undone.")) return;
    try { await api(`/admin/${path}/${row._id}`, { method: "DELETE", token }); load(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <>
      <PageHeader title={title} description={description}>
        <div className="relative">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !w-56 !pl-9" placeholder={`Search ${title.toLowerCase()}`} aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!readOnly && <button className="btn btn-primary" onClick={() => open(null)}><Icon name="plus" size={16} /> {addLabel ?? `Add ${title.replace(/(?<!s)s$/, "").toLowerCase()}`}</button>}
      </PageHeader>
      {error && !editing && <Notice tone="red">{error}</Notice>}
      {rows === null ? <div className="h-40 animate-pulse rounded-2xl bg-surface" /> : (
        <Table head={[...columns.map((c) => c.label), ""]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r._id}>
              {columns.map((c) => <td key={c.label} className="td">{c.render(r)}</td>)}
              <td className="td whitespace-nowrap text-right">
                {(!canEdit || canEdit(r)) ? (
                  <span className="inline-flex gap-1">
                    <IconButton icon={readOnly ? "eye" : "edit"} label={readOnly ? "View" : "Edit"} onClick={() => open(r)} />
                    {!noDelete && !readOnly && <IconButton icon="trash" tone="danger" label="Delete" onClick={() => remove(r)} />}
                  </span>
                ) : <span className="text-xs text-muted">Owner</span>}
              </td>
            </tr>
          ))}
        </Table>
      )}
      {editing && (
        <Modal title={editing.row ? `Edit ${title.replace(/(?<!s)s$/, "")}` : `New ${title.replace(/(?<!s)s$/, "")}`} onClose={() => setEditing(null)} wide={wide}>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            {fields.filter((f) => !(editing.row && f.hideOnEdit)).map((f) => (
              <div key={f.key} className={f.full || ["textarea", "tags", "images", "image", "packs", "multiref", "multicheck"].includes(f.type) ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={`f-${f.key}`}>{f.label}{f.required && " *"}</label>
                <FieldInput f={f} value={form[f.key]} onChange={(v) => setForm((s) => ({ ...s, [f.key]: v }))} refs={refs} />
                {f.help && f.type !== "checkbox" && <p className="mt-1 text-xs text-muted">{f.help}</p>}
              </div>
            ))}
            <div className="flex items-center gap-3 sm:col-span-2">
              <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              {error && <Notice tone="red">{error}</Notice>}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
