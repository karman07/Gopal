"use client";
import SmartImg from "@/components/ui/SmartImg";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/app/constants";
import { api } from "@/lib/client";
import { getCountries, type Country, type Place } from "@/lib/geo";
import { imgUrl } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { signOut, updateUser, type User } from "@/store/slices";
import DatePicker from "@/components/ui/DatePicker";
import CountryCodePicker from "./CountryCodePicker";
import PlaceSearch from "./PlaceSearch";

interface Address { _id?: string; label?: string; name: string; phoneCode: string; phone: string; line1: string; line2?: string; city: string; state: string; country: string; pincode: string }
const EMPTY: Address = { label: "", name: "", phoneCode: "+91", phone: "", line1: "", line2: "", city: "", state: "", country: "India", pincode: "" };

const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-gold";
const label = "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-muted";

function Avatar({ user, size = 96 }: { user: User; size?: number }) {
  const src = imgUrl(user.avatar);
  const initial = (user.name ?? user.phone ?? "?").trim().charAt(0).toUpperCase();
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <SmartImg src={src} alt="Your profile picture" width={size} height={size} className="rounded-full border border-line object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden="true" className="grid place-items-center rounded-full bg-green font-serif text-3xl text-cream" style={{ width: size, height: size }}>{initial}</span>;
}

const showPhone = (p?: string) => (!p ? "" : p.startsWith("+") ? p : `+91 ${p}`);

export default function ProfileView({ token }: { token: string }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user)!;
  const [d, setD] = useState({
    name: user.name ?? "", email: user.email ?? "", dob: user.dob ?? "", gender: user.gender ?? "", altPhone: user.altPhone ?? "",
    dosha: user.dosha ?? "", healthConcerns: user.healthConcerns ?? [], allergies: user.allergies ?? "",
    emailUpdates: user.emailUpdates !== false,
  });
  async function sendCode() {
    setVBusy(true); setVMsg(null);
    try { await api("/me/email/send-code", { method: "POST", token, body: {} }); setVStep("code"); setVMsg({ ok: true, text: `We sent a 6-digit code to ${user.email}. It works for 10 minutes.` }); }
    catch (err) { setVMsg({ ok: false, text: (err as Error).message }); } finally { setVBusy(false); }
  }
  async function confirmCode(e: React.FormEvent) {
    e.preventDefault(); setVBusy(true); setVMsg(null);
    try { dispatch(updateUser(await api<User>("/me/email/verify", { token, body: { code: vCode } }))); setVStep("idle"); setVCode(""); setVMsg({ ok: true, text: "Your email is verified. Thank you!" }); }
    catch (err) { setVMsg({ ok: false, text: (err as Error).message }); } finally { setVBusy(false); }
  }
  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));
  const toggleConcern = (c: string) => set("healthConcerns", d.healthConcerns.includes(c) ? d.healthConcerns.filter((x) => x !== c) : [...d.healthConcerns, c]);
  // how complete the profile is, so people know what is still missing
  const checks: [string, boolean][] = [["Name", !!d.name.trim()], ["Email", !!d.email.trim()], ["Date of birth", !!d.dob], ["Gender", !!d.gender], ["Body type", !!d.dosha], ["Health interests", d.healthConcerns.length > 0], ["Saved address", (user.addresses ?? []).length > 0], ["Photo", !!user.avatar]];
  const done = checks.filter(([, ok]) => ok).length;
  const pct = Math.round((done / checks.length) * 100);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [vStep, setVStep] = useState<"idle" | "code">("idle");
  const [vCode, setVCode] = useState("");
  const [vMsg, setVMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [vBusy, setVBusy] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const addresses = (user.addresses ?? []) as Address[];
  useEffect(() => { getCountries().then(setCountries); }, []);

  const patch = async (body: Record<string, unknown>) => dispatch(updateUser(await api<User>("/me", { method: "PATCH", token, body })));

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { await patch({ name: d.name.trim(), ...(d.email.trim() && { email: d.email.trim() }), dob: d.dob, gender: d.gender, altPhone: d.altPhone.trim(), dosha: d.dosha, healthConcerns: d.healthConcerns, allergies: d.allergies.trim(), emailUpdates: d.emailUpdates }); setMsg({ ok: true, text: "Your details have been saved." }); }
    catch (err) { setMsg({ ok: false, text: (err as Error).message }); } finally { setBusy(false); }
  }

  async function uploadAvatar(f: File | undefined) {
    if (!f) return;
    setMsg(null);
    if (f.size > 6 * 1024 * 1024) return setMsg({ ok: false, text: "Please choose an image under 6 MB." });
    const fd = new FormData();
    fd.append("file", f);
    try {
      const res = await fetch(`${API_BASE_URL}/me/avatar`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(", ") : data.message);
      dispatch(updateUser(data));
      setMsg({ ok: true, text: "Profile picture updated." });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    if (file.current) file.current.value = "";
  }

  async function saveAddresses(next: Address[]) {
    setBusy(true); setMsg(null);
    try { await patch({ addresses: next }); setEditing(null); setMsg({ ok: true, text: "Addresses saved." }); }
    catch (err) { setMsg({ ok: false, text: (err as Error).message }); } finally { setBusy(false); }
  }

  const fill = (p: Place) => setEditing((a) => a && ({ ...a, line1: p.line1 || a.line1, city: p.city || a.city, state: p.state || a.state, country: p.country || a.country, pincode: p.pincode || a.pincode }));

  return (
    <div className="space-y-12">
      <div className="card flex items-center gap-5 p-5">
        <Avatar user={user} />
        <div>
          <p className="font-serif text-2xl">{user.name || "Welcome"}</p>
          <p className="text-sm text-muted">{showPhone(user.phone)}</p>
          <div className="mt-3 flex gap-3">
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" id="avatar-file" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
            <label htmlFor="avatar-file" className="btn-secondary cursor-pointer !px-4 !py-2 !text-[10px]">{user.avatar ? "Change photo" : "Upload photo"}</label>
            {user.avatar && <button type="button" className="text-xs text-muted underline underline-offset-4" onClick={async () => { try { await patch({ avatar: null }); } catch (err) { setMsg({ ok: false, text: (err as Error).message }); } }}>Remove</button>}
          </div>
        </div>
      </div>

      <section className="card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl">Profile completeness</h2>
            <p className="text-sm text-muted">{pct === 100 ? "Your profile is complete. Thank you!" : `Complete your profile to get better product and consultation suggestions.`}</p>
          </div>
          <span className="font-serif text-3xl text-green">{pct}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-gold to-green transition-all duration-500" style={{ width: `${pct}%` }} /></div>
        <ul className="mt-3 flex flex-wrap gap-2">{checks.map(([l, ok]) => <li key={l} className={`rounded-full px-3 py-1 text-[11px] ${ok ? "bg-green/10 text-green" : "bg-surface text-muted"}`}>{ok ? "✓" : "○"} {l}</li>)}</ul>
        {user.memberSince && <p className="mt-4 text-xs text-muted">Member since {new Date(user.memberSince).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>}
      </section>

      <form onSubmit={saveDetails} className="space-y-8">
        <section className="card space-y-4 p-5 md:p-6">
          <h2 className="font-serif text-2xl">Personal details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={label} htmlFor="p-name">Full name</label><input id="p-name" required className={input} value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" /></div>
            <div><label className={label} htmlFor="p-email">Email</label><input id="p-email" className={input} type="email" value={d.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
              {user.email && d.email.trim().toLowerCase() === user.email.toLowerCase() && (
                <div className="mt-2 text-xs">
                  {user.emailVerified ? <span className="font-semibold text-green">✓ Verified</span> : (
                    <>
                      <span className="text-muted">Not verified yet. </span>
                      {vStep === "idle" && <button type="button" disabled={vBusy} onClick={sendCode} className="font-semibold text-gold underline underline-offset-4">{vBusy ? "Sending…" : "Send me a code"}</button>}
                    </>
                  )}
                  {vStep === "code" && !user.emailVerified && (
                    <form onSubmit={confirmCode} className="mt-2 flex gap-2">
                      <input inputMode="numeric" maxLength={6} value={vCode} onChange={(e) => setVCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" aria-label="Verification code" className={`${input} !py-2 tracking-[0.3em]`} />
                      <button disabled={vBusy || vCode.length !== 6} className="btn-primary !px-4 !py-2 !text-[10px]">Verify</button>
                    </form>
                  )}
                  {vMsg && <p role="status" className={`mt-1.5 ${vMsg.ok ? "text-green" : "text-logo-red"}`}>{vMsg.text}</p>}
                </div>
              )}
              {user.email && d.email.trim().toLowerCase() !== user.email.toLowerCase() && <p className="mt-2 text-xs text-muted">Save your changes, then you can verify the new email.</p>}
            </div>
            <div><label className={label} htmlFor="p-dob">Date of birth</label><DatePicker id="p-dob" ariaLabel="Date of birth" className={input} max={new Date().toISOString().slice(0, 10)} value={d.dob} onChange={(v) => set("dob", v)} placeholder="Select your date of birth" /></div>
            <div>
              <span className={label}>Gender</span>
              <div className="flex gap-2">{[["female", "Female"], ["male", "Male"], ["other", "Other"]].map(([v, l]) => <button type="button" key={v} aria-pressed={d.gender === v} onClick={() => set("gender", d.gender === v ? "" : v)} className={`flex-1 rounded-xl border px-3 py-3 text-sm transition-colors ${d.gender === v ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`}>{l}</button>)}</div>
            </div>
            <div><label className={label} htmlFor="p-phone">Mobile (used to sign in)</label><input id="p-phone" disabled className={`${input} bg-surface text-muted`} value={showPhone(user.phone)} /></div>
            <div><label className={label} htmlFor="p-alt">Alternate phone (optional)</label><input id="p-alt" className={input} type="tel" inputMode="tel" value={d.altPhone} onChange={(e) => set("altPhone", e.target.value)} autoComplete="tel" /></div>
          </div>
        </section>

        <section className="card space-y-5 p-5 md:p-6">
          <div>
            <h2 className="font-serif text-2xl">Wellness profile</h2>
            <p className="text-sm text-muted">Optional. It helps our vaidyas and assistant suggest the right products. We never sell your data.</p>
          </div>
          <div>
            <span className={label}>Body type (dosha)</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["vata", "Vata", "Light, dry, restless"], ["pitta", "Pitta", "Warm, sharp, driven"], ["kapha", "Kapha", "Calm, steady, heavy"], ["unsure", "Not sure", "Take the quiz"]].map(([v, l, h]) => (
                <button type="button" key={v} aria-pressed={d.dosha === v} onClick={() => set("dosha", d.dosha === v ? "" : v)} className={`rounded-xl border p-3 text-left transition-colors ${d.dosha === v ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`}>
                  <span className="block font-serif text-lg leading-tight">{l}</span><span className={`text-[11px] ${d.dosha === v ? "text-cream/80" : "text-muted"}`}>{h}</span>
                </button>
              ))}
            </div>
            {(d.dosha === "unsure" || !d.dosha) && <Link href="/dosha-quiz" className="mt-2 inline-block text-xs font-semibold uppercase tracking-[0.18em] text-gold">Take the dosha quiz →</Link>}
          </div>
          <div>
            <span className={label}>Health interests</span>
            <div className="flex flex-wrap gap-2">
              {["Digestion", "Immunity", "Hair care", "Skin care", "Weight", "Stress & sleep", "Joint health", "Diabetes care", "Women's health", "Energy"].map((c) => (
                <button type="button" key={c} aria-pressed={d.healthConcerns.includes(c)} onClick={() => toggleConcern(c)} className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${d.healthConcerns.includes(c) ? "border-green bg-green text-cream" : "border-line bg-white hover:border-gold"}`}>{c}</button>
              ))}
            </div>
          </div>
          <div>
            <label className={label} htmlFor="p-allergies">Allergies or medical conditions</label>
            <textarea id="p-allergies" rows={3} maxLength={400} className={input} placeholder="For example: allergic to nuts, taking blood pressure medicine" value={d.allergies} onChange={(e) => set("allergies", e.target.value)} />
            <p className="mt-1 text-right text-[11px] text-muted">{d.allergies.length}/400</p>
          </div>
        </section>

        <section className="card space-y-3 p-5 md:p-6">
          <h2 className="font-serif text-2xl">Communication preferences</h2>
          {([["emailUpdates", "Email updates", "Order and appointment updates, offers and health tips by email"]] as const).map(([k, l, h]) => (
            <label key={k} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
              <span><span className="block text-sm font-medium">{l}</span><span className="text-xs text-muted">{h}</span></span>
              <input type="checkbox" role="switch" checked={d[k]} onChange={(e) => set(k, e.target.checked)} className="size-5 accent-[#1F3D2B]" />
            </label>
          ))}
        </section>

        <div className="flex items-center gap-4">
          <button className="btn-primary" disabled={busy || !d.name.trim()}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl">Saved addresses</h2>
          {!editing && addresses.length < 10 && <button className="btn-secondary !px-4 !py-2 !text-[10px]" onClick={() => setEditing({ ...EMPTY, name: user.name ?? "", phone: user.phone ?? "" })}>Add address</button>}
        </div>

        {editing && (
          <form className="card mb-5 space-y-4 p-5" onSubmit={(e) => {
            e.preventDefault();
            const a = { ...editing, line2: editing.line2 || undefined, label: editing.label || undefined };
            saveAddresses(a._id ? addresses.map((x) => (x._id === a._id ? a : x)) : [...addresses, a]);
          }}>
            <PlaceSearch onPick={fill} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="a-name">Recipient name</label><input id="a-name" required className={input} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><label className={label} htmlFor="a-label">Label (Home, Work…)</label><input id="a-label" className={input} value={editing.label ?? ""} onChange={(e) => setEditing({ ...editing, label: e.target.value })} /></div>
              <div className="sm:col-span-2">
                <span className={label}>Phone</span>
                <div className="flex gap-2">
                  <CountryCodePicker value={editing.phoneCode} onChange={(dial) => setEditing({ ...editing, phoneCode: dial })} />
                  <input required inputMode="numeric" aria-label="Phone number" className={input} value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value.replace(/\D/g, "").slice(0, 14) })} />
                </div>
              </div>
              <div className="sm:col-span-2"><label className={label} htmlFor="a-l1">Address line 1</label><input id="a-l1" required className={input} value={editing.line1} onChange={(e) => setEditing({ ...editing, line1: e.target.value })} autoComplete="address-line1" /></div>
              <div className="sm:col-span-2"><label className={label} htmlFor="a-l2">Address line 2 (optional)</label><input id="a-l2" className={input} value={editing.line2 ?? ""} onChange={(e) => setEditing({ ...editing, line2: e.target.value })} autoComplete="address-line2" /></div>
              <div><label className={label} htmlFor="a-city">City</label><input id="a-city" required className={input} value={editing.city} onChange={(e) => setEditing({ ...editing, city: e.target.value })} autoComplete="address-level2" /></div>
              <div><label className={label} htmlFor="a-state">State</label><input id="a-state" required className={input} value={editing.state} onChange={(e) => setEditing({ ...editing, state: e.target.value })} autoComplete="address-level1" /></div>
              <div>
                <label className={label} htmlFor="a-country">Country</label>
                <select id="a-country" className={input} value={editing.country} onChange={(e) => setEditing({ ...editing, country: e.target.value })}>
                  {!countries.some((c) => c.name === editing.country) && <option>{editing.country}</option>}
                  {countries.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div><label className={label} htmlFor="a-pin">Pincode / postal code</label><input id="a-pin" required className={input} value={editing.pincode} onChange={(e) => setEditing({ ...editing, pincode: e.target.value.slice(0, 10) })} autoComplete="postal-code" /></div>
            </div>
            <div className="flex gap-3">
              <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save address"}</button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}

        {addresses.length === 0 && !editing ? <p className="text-sm text-muted">No saved addresses yet.</p> : (
          <ul className="space-y-3">
            {addresses.map((a) => (
              <li key={a._id ?? a.line1} className="card flex items-start justify-between gap-4 p-4 text-sm font-light">
                <div>
                  {a.label && <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">{a.label}</span>}
                  <p className="font-normal">{a.name} <span className="text-muted">· {a.phoneCode ?? "+91"} {a.phone}</span></p>
                  <p>{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.pincode}, {a.country ?? "India"}</p>
                </div>
                <div className="flex shrink-0 gap-3 text-xs">
                  <button className="underline underline-offset-4" onClick={() => setEditing({ ...EMPTY, ...a })}>Edit</button>
                  <button className="text-logo-red underline underline-offset-4" onClick={() => saveAddresses(addresses.filter((x) => x._id !== a._id))}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green" : "text-logo-red"}`}>{msg.text}</p>}

    </div>
  );
}
