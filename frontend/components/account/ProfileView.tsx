"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/app/constants";
import { api } from "@/lib/client";
import { getCountries, type Country, type Place } from "@/lib/geo";
import { imgUrl } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { signOut, updateUser, type User } from "@/store/slices";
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
    ? <img src={src} alt="Your profile picture" width={size} height={size} className="rounded-full border border-line object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden="true" className="grid place-items-center rounded-full bg-green font-serif text-3xl text-cream" style={{ width: size, height: size }}>{initial}</span>;
}

const showPhone = (p?: string) => (!p ? "" : p.startsWith("+") ? p : `+91 ${p}`);

export default function ProfileView({ token }: { token: string }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user)!;
  const [name, setName] = useState(user.name ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const addresses = (user.addresses ?? []) as Address[];
  useEffect(() => { getCountries().then(setCountries); }, []);

  const patch = async (body: Record<string, unknown>) => dispatch(updateUser(await api<User>("/me", { method: "PATCH", token, body })));

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { await patch({ name: name.trim(), ...(email.trim() && { email: email.trim() }) }); setMsg({ ok: true, text: "Details saved." }); }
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
      <div className="flex items-center gap-5">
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

      <form onSubmit={saveDetails} className="space-y-4">
        <h2 className="font-serif text-2xl">Personal details</h2>
        <div><label className={label} htmlFor="p-name">Full name</label><input id="p-name" required className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        <div><label className={label} htmlFor="p-email">Email</label><input id="p-email" className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label className={label} htmlFor="p-phone">Mobile (used to sign in)</label><input id="p-phone" disabled className={`${input} bg-surface text-muted`} value={showPhone(user.phone)} /></div>
        <button className="btn-primary" disabled={busy || !name.trim()}>{busy ? "Saving…" : "Save details"}</button>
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

      <div className="flex flex-wrap gap-3 border-t border-line pt-8">
        <Link href="/orders" className="btn-secondary">My orders</Link>
        <Link href="/wishlist" className="btn-secondary">Wishlist</Link>
        <button className="btn-secondary" onClick={() => dispatch(signOut())}>Sign out</button>
      </div>
    </div>
  );
}
