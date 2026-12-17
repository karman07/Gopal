"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Notice, PageHeader } from "@/components/ui";
import Icon from "@/components/Icon";
import { api } from "@/lib/api";

type Row = { key: string; label: string; type?: "text" | "number" | "textarea" };
const GROUPS: { key: string; title: string; note?: string; rows: Row[] }[] = [
  { key: "store", title: "Store details", rows: [{ key: "name", label: "Store name" }, { key: "address", label: "Address", type: "textarea" }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" }, { key: "timings", label: "Timings" }, { key: "mapEmbedUrl", label: "Google Maps embed URL" }] },
  { key: "licences", title: "Licences (shown in footer)", rows: [{ key: "ayush", label: "AYUSH licence no." }, { key: "gmp", label: "GMP certificate no." }, { key: "fssai", label: "FSSAI licence no." }] },
  { key: "gst", title: "GST", note: "Prices on the site are inclusive of all taxes.", rows: [{ key: "number", label: "GSTIN (printed on invoices)" }, { key: "ratePercent", label: "GST rate %", type: "number" }] },
  { key: "socials", title: "Social links", rows: [{ key: "instagram", label: "Instagram URL" }, { key: "facebook", label: "Facebook URL" }, { key: "youtube", label: "YouTube URL" }] },
  { key: "policies", title: "Policy text", note: "Start a line with ## for a heading and - for a bullet point. A blank line starts a new paragraph. Empty fields use the default text.", rows: ["terms", "privacy", "shipping", "refund", "cancellation"].map((k) => ({ key: k, label: k[0].toUpperCase() + k.slice(1), type: "textarea" as const })) },
  { key: "integrations", title: "Order & contact emails", note: "Every new order and contact message is emailed (via Resend) to the customer and to the owner account. Add extra addresses here, separated by commas. The Resend key is set on the server (RESEND_API_KEY).", rows: [{ key: "notifyEmails", label: "Extra admin emails for alerts" }] },
];

function Group({ g, initial }: { g: (typeof GROUPS)[number]; initial: any }) {
  const { token } = useAuth();
  const [v, setV] = useState<Record<string, any>>(initial ?? {});
  const [msg, setMsg] = useState<{ t: "green" | "red"; m: string } | null>(null);
  return (
    <form className="card space-y-4 p-6" onSubmit={async (e) => {
      e.preventDefault();
      try { await api(`/admin/settings/${g.key}`, { method: "PUT", body: v, token }); setMsg({ t: "green", m: "Saved" }); } catch (x) { setMsg({ t: "red", m: (x as Error).message }); }
    }}>
      <h2 className="text-2xl">{g.title}</h2>
      {g.note && <p className="text-xs text-muted">{g.note}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {g.rows.map((r) => (
          <div key={r.key} className={r.type === "textarea" ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor={`${g.key}-${r.key}`}>{r.label}</label>
            {r.type === "textarea"
              ? <textarea id={`${g.key}-${r.key}`} className="input" rows={4} value={v[r.key] ?? ""} onChange={(e) => setV({ ...v, [r.key]: e.target.value })} />
              : <input id={`${g.key}-${r.key}`} className="input" type={r.type ?? "text"} value={v[r.key] ?? ""} onChange={(e) => setV({ ...v, [r.key]: r.type === "number" ? Number(e.target.value) : e.target.value })} />}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3"><button className="btn btn-primary">Save</button>{msg && <Notice tone={msg.t}>{msg.m}</Notice>}</div>
    </form>
  );
}

function Delivery({ initial }: { initial: any }) {
  const { token } = useAuth();
  const [mode, setMode] = useState<"distance" | "zones">(initial?.mode === "zones" ? "zones" : "distance");
  const [origin, setOrigin] = useState<string>(initial?.originPincode ?? "110006");
  const [freeAbove, setFreeAbove] = useState<number | undefined>(initial?.freeAbove ?? 999);
  const [tiers, setTiers] = useState<{ uptoKm: number; charge: number }[]>(initial?.tiers ?? [{ uptoKm: 10, charge: 30 }, { uptoKm: 50, charge: 50 }, { uptoKm: 250, charge: 70 }, { uptoKm: 750, charge: 90 }, { uptoKm: 1500, charge: 120 }, { uptoKm: 4000, charge: 160 }]);
  const [zones, setZones] = useState<any[]>(initial?.zones ?? []);
  const [msg, setMsg] = useState<{ t: "green" | "red"; m: string } | null>(null);
  const set = (i: number, k: string, val: any) => setZones(zones.map((z, idx) => (idx === i ? { ...z, [k]: val } : z)));
  const setTier = (i: number, k: "uptoKm" | "charge", val: number) => setTiers(tiers.map((t, idx) => (idx === i ? { ...t, [k]: val } : t)));
  return (
    <form className="card space-y-6 p-4 sm:p-6" onSubmit={async (e) => {
      e.preventDefault();
      if (mode === "distance" && !/^\d{6}$/.test(origin)) return setMsg({ t: "red", m: "Enter the 6-digit pincode your parcels ship from." });
      const clean = [...tiers].filter((t) => t.uptoKm > 0).sort((a, b) => a.uptoKm - b.uptoKm);
      try { await api("/admin/settings/delivery", { method: "PUT", body: { mode, originPincode: origin, freeAbove, tiers: clean, zones }, token }); setTiers(clean); setMsg({ t: "green", m: "Saved" }); } catch (x) { setMsg({ t: "red", m: (x as Error).message }); }
    }}>
      <div>
        <h2 className="text-2xl">Delivery charges</h2>
        <p className="mt-1 text-xs text-muted">Choose how the delivery charge is worked out at checkout.</p>
        <div role="radiogroup" aria-label="Delivery pricing" className="mt-3 inline-flex rounded-xl border border-line bg-white p-1 text-sm">
          {([["distance", "By distance"], ["zones", "By pincode zone"]] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => setMode(v)} className={`rounded-lg px-4 py-2 transition-colors ${mode === v ? "bg-green text-cream" : "text-muted hover:text-green"}`}>{l}</button>
          ))}
        </div>
      </div>

      {mode === "distance" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="d-origin">Ship-from pincode</label><input id="d-origin" className="input" inputMode="numeric" maxLength={6} placeholder="e.g. 110006" value={origin} onChange={(e) => setOrigin(e.target.value.replace(/\D/g, ""))} /></div>
            <div><label className="label" htmlFor="d-free">Free delivery above (₹)</label><input id="d-free" className="input" type="number" min={0} placeholder="blank = never free" value={freeAbove ?? ""} onChange={(e) => setFreeAbove(e.target.value === "" ? undefined : Number(e.target.value))} /></div>
          </div>
          <div>
            <span className="label">Distance slabs</span>
            <p className="mb-2 text-xs text-muted">Distance is the approximate road distance between your ship-from pincode and the customer&apos;s pincode. The first slab that fits is used; beyond the last slab we do not deliver.</p>
            <div className="space-y-2">
              {tiers.map((t, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 rounded-xl border border-line bg-white p-3">
                  <div><label className="label" htmlFor={`t-km-${i}`}>Up to (km)</label><input id={`t-km-${i}`} className="input" type="number" min={1} value={t.uptoKm} onChange={(e) => setTier(i, "uptoKm", Number(e.target.value))} /></div>
                  <div><label className="label" htmlFor={`t-ch-${i}`}>Charge (₹)</label><input id={`t-ch-${i}`} className="input" type="number" min={0} value={t.charge} onChange={(e) => setTier(i, "charge", Number(e.target.value))} /></div>
                  <button type="button" aria-label="Remove slab" className="btn btn-sm !px-2 text-red-700 hover:bg-red-50" onClick={() => setTiers(tiers.filter((_, k) => k !== i))}><Icon name="trash" size={15} /></button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-secondary mt-3" onClick={() => setTiers([...tiers, { uptoKm: (tiers[tiers.length - 1]?.uptoKm ?? 0) + 500, charge: (tiers[tiers.length - 1]?.charge ?? 50) + 20 }])}><Icon name="plus" size={16} /> Add slab</button>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-xl">{mode === "distance" ? "Fallback zones" : "Delivery zones"}</h3>
        <p className="mb-2 text-xs text-muted">{mode === "distance" ? "Used only when a pincode cannot be located on the map. " : ""}Charge is chosen by the longest matching pincode prefix (e.g. 4110 beats 41). An empty prefix matches every pincode. Pincodes with no matching zone are not serviceable.</p>
        <div className="space-y-2">
          {zones.map((z, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_1.5fr_.7fr_.8fr_auto]">
              <input className="input" aria-label="Zone name" placeholder="Zone name" value={z.name} onChange={(e) => set(i, "name", e.target.value)} />
              <input className="input" aria-label="Pincode prefixes" placeholder="Prefixes, comma separated (blank = all)" value={(z.pincodePrefixes ?? []).join(",")} onChange={(e) => set(i, "pincodePrefixes", e.target.value.split(",").map((s) => s.trim()))} />
              <input className="input" aria-label="Charge" type="number" min={0} placeholder="Charge ₹" value={z.charge} onChange={(e) => set(i, "charge", Number(e.target.value))} />
              <input className="input" aria-label="Free above" type="number" min={0} placeholder="Free above ₹" value={z.freeAbove ?? ""} onChange={(e) => set(i, "freeAbove", e.target.value === "" ? undefined : Number(e.target.value))} />
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setZones(zones.filter((_, k) => k !== i))}>Remove</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-secondary mt-3" onClick={() => setZones([...zones, { name: "", pincodePrefixes: [""], charge: 60, freeAbove: 999 }])}>+ Add zone</button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4"><button className="btn btn-primary">Save delivery settings</button>{msg && <Notice tone={msg.t}>{msg.m}</Notice>}</div>
    </form>
  );
}

function Chat({ set }: { set: boolean }) {
  const { token } = useAuth();
  const [isSet, setIsSet] = useState(set);
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<{ t: "green" | "red"; m: string } | null>(null);
  return (
    <form className="card space-y-4 p-6" onSubmit={async (e) => {
      e.preventDefault();
      try { await api("/admin/settings/secrets/gemini", { method: "PUT", body: { apiKey: key }, token }); setIsSet(true); setKey(""); setMsg({ t: "green", m: "Key saved (encrypted)" }); } catch (x) { setMsg({ t: "red", m: (x as Error).message }); }
    }}>
      <h2 className="text-2xl">Website Chat Assistant (Gemini key)</h2>
      <p className="text-xs text-muted">Stored AES-256-GCM encrypted and never shown again. Without a key the assistant still answers from the catalogue using simple matching.</p>
      <p className="text-sm">Status: <b>{isSet ? "Key saved" : "No key"}</b></p>
      <div><label className="label" htmlFor="gk">New Gemini API key</label><input id="gk" className="input" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></div>
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={key.length < 10}>Save key</button>
        {isSet && <button type="button" className="btn btn-danger" onClick={async () => { await api("/admin/settings/secrets/gemini", { method: "DELETE", token }); setIsSet(false); setMsg({ t: "green", m: "Key removed" }); }}>Remove key</button>}
        {msg && <Notice tone={msg.t}>{msg.m}</Notice>}
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { token } = useAuth();
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (token) api("/admin/settings", { token }).then(setS).catch((e) => setErr(e.message)); }, [token]);
  if (err) return <Notice tone="red">{err}</Notice>;
  if (!s) return <div className="h-60 animate-pulse rounded-2xl bg-surface" />;
  return (
    <>
      <PageHeader title="Settings" label="Store" />
      <div className="space-y-6">
        {GROUPS.slice(0, 3).map((g) => <Group key={g.key} g={g} initial={s[g.key]} />)}
        <Delivery initial={s.delivery} />
        {GROUPS.slice(3).map((g) => <Group key={g.key} g={g} initial={s[g.key]} />)}
        <Chat set={s.chatAssistant?.geminiKeySet} />
      </div>
    </>
  );
}
