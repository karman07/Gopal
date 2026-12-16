"use client";
import { track } from "@/lib/track";
import SmartImg from "@/components/ui/SmartImg";

import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import CountryCodePicker from "@/components/account/CountryCodePicker";
import PlaceSearch from "@/components/account/PlaceSearch";
import { API_BASE_URL } from "@/app/constants";
import type { Place } from "@/lib/geo";
import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { confirmFirebaseOtp, firebaseEnabled, friendlyFirebaseError, sendFirebaseOtp } from "@/lib/firebase";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeAuth, setWishlist, signedIn, updateUser, type User } from "@/store/slices";

/** Phone OTP sign-in. Name, email and address are collected at checkout, not here. */
export default function AuthModal() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.auth.modal);
  const [dial, setDial] = useState("+91");
  const [national, setNational] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [welcome, setWelcome] = useState<{ token: string } | null>(null); // new user: collect details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [addr, setAddr] = useState({ line1: "", line2: "", city: "", state: "", country: "India", pincode: "" });
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  // Indian numbers are 10 digits and stored without the code; other countries as +<code><number>.
  const india = dial === "+91";
  const phone = india ? national : `${dial}${national}`;
  const e164 = `${dial}${national}`;
  const validPhone = india ? /^[6-9]\d{9}$/.test(national) : national.length >= 6 && national.length <= 13;
  const visible = open || !!welcome;
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [visible]);
  if (!open && !welcome) return null;

  const close = () => { dispatch(closeAuth()); setWelcome(null); setStep("phone"); setCode(""); setError(""); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      if (firebaseEnabled) {
        await sendFirebaseOtp(e164, "recaptcha-container");
      } else {
        const r = await api<{ devCode?: string }>("/auth/otp/request", { body: { phone } });
        setDevCode(r.devCode ?? null);
      }
      setStep("code"); setWait(30);
    } catch (err) { setError(firebaseEnabled ? friendlyFirebaseError(err) : (err as Error).message); } finally { setBusy(false); }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = firebaseEnabled
        ? await api<{ token: string; user: User }>("/auth/firebase", { body: { idToken: await confirmFirebaseOtp(code) } })
        : await api<{ token: string; user: User }>("/auth/otp/verify", { body: { phone, code } });
      dispatch(signedIn(r));
      track({ type: "event", name: r.user.isNew ? "sign_up" : "sign_in" });
      if (r.user.isNew) setWelcome({ token: r.token });
      api<{ _id: string }[]>("/me/wishlist", { token: r.token }).then((w) => dispatch(setWishlist(w.map((p) => p._id)))).catch(() => undefined);
      setStep("phone"); setCode("");
    } catch (err) { setError(firebaseEnabled ? friendlyFirebaseError(err) : (err as Error).message); } finally { setBusy(false); }
  }

  function pickPhoto(f?: File) {
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) return setError("Please choose an image under 6 MB.");
    setError(""); setPhoto(f);
    setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(f); });
  }
  const fillPlace = (p: Place) => setAddr((a) => ({ line1: p.line1 || a.line1, line2: a.line2, city: p.city || a.city, state: p.state || a.state, country: p.country || a.country, pincode: p.pincode || a.pincode }));
  const hasAddr = Object.entries(addr).some(([k, v]) => k !== "country" && k !== "line2" && v.trim());
  const addrOk = !hasAddr || (addr.line1.trim() && addr.city.trim() && addr.state.trim() && addr.pincode.trim());

  async function saveWelcome(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const token = welcome!.token;
      let avatarUser: User | null = null;
      if (photo) {
        const fd = new FormData(); fd.append("file", photo);
        const res = await fetch(`${API_BASE_URL}/me/avatar`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(", ") : data.message);
        avatarUser = data;
      }
      const digits = national.replace(/\D/g, "");
      const body: Record<string, unknown> = { name: name.trim(), ...(email.trim() && { email: email.trim() }) };
      if (hasAddr && addrOk) {
        body.addresses = [{ label: "Home", name: name.trim(), phoneCode: dial, phone: digits, line1: addr.line1.trim(), ...(addr.line2.trim() && { line2: addr.line2.trim() }), city: addr.city.trim(), state: addr.state.trim(), country: addr.country.trim() || "India", pincode: addr.pincode.trim() }];
      }
      const u = await api<User>("/me", { method: "PATCH", token, body });
      dispatch(updateUser({ ...u, ...(avatarUser?.avatar ? { avatar: avatarUser.avatar } : {}) }));
      if (preview) URL.revokeObjectURL(preview);
      setWelcome(null); setPhoto(null); setPreview(null);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  const field = "w-full rounded-xl border border-line bg-white px-4 py-3.5 text-base outline-none transition-colors duration-300 focus:border-gold focus:ring-2 focus:ring-gold/20";
  const title = welcome ? "Complete your profile" : step === "code" ? "Enter the code" : "Sign in or create account";
  const sub = welcome ? "Add a few details now so checkout is one tap later. Everything except your name is optional." : step === "code" ? "We sent a 6-digit code by SMS." : "Track orders, save addresses and check out faster.";
  return (
    // data-lenis-prevent: the smooth-scroll library must not swallow the wheel here, so this overlay scrolls natively.
    // min-h-full + my-auto (not grid centering) keeps the top of a tall dialog reachable.
    <div data-lenis-prevent className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="fixed inset-0 bg-green-deep/70 backdrop-blur-sm" onClick={close} />
      <div className="relative flex min-h-full items-start justify-center p-4 sm:items-center" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`relative w-full ${welcome ? "max-w-lg" : "max-w-md"} overflow-visible rounded-3xl border border-line bg-cream shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)]`}>
        <div className="relative overflow-hidden rounded-t-3xl bg-green-deep px-7 pb-7 pt-8 text-cream">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-gold/15 blur-2xl" />
          <button className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-cream/80 transition-colors hover:bg-cream/10 hover:text-cream" aria-label="Close" onClick={close}><Icon name="close" size={18} /></button>
          <Logo variant="cream" height={40} />
          <h2 id="auth-title" className="mt-5 font-serif text-[1.75rem] font-light leading-tight md:text-3xl">{title}</h2>
          <p className="mt-1.5 text-sm font-light text-cream/75">{sub}</p>
          {!welcome && (
            <ol className="mt-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em]" aria-label="Progress">
              {["Mobile", "Verify"].map((l, i) => {
                const on = (step === "phone" ? 0 : 1) >= i;
                return <li key={l} className={`flex items-center gap-2 ${on ? "text-gold" : "text-cream/40"}`}><span className={`grid size-5 place-items-center rounded-full border text-[10px] ${on ? "border-gold bg-gold text-green-deep" : "border-cream/30"}`}>{i + 1}</span>{l}{i === 0 && <span className="mx-1 h-px w-6 bg-cream/25" />}</li>;
              })}
            </ol>
          )}
        </div>

        <div className="px-7 pb-7 pt-6">
          {welcome ? (
            <form onSubmit={saveWelcome} className="space-y-5">
              <div className="flex items-center gap-4">
                {preview
                  ? /* eslint-disable-next-line @next/next/no-img-element */ <SmartImg src={preview} alt="Your photo" className="size-20 shrink-0 rounded-full border border-line object-cover" />
                  : <span className="grid size-20 shrink-0 place-items-center rounded-full border border-dashed border-line bg-white font-serif text-3xl text-muted">{name.trim()[0]?.toUpperCase() || "+"}</span>}
                <div>
                  <input id="au-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
                  <label htmlFor="au-photo" className="btn-secondary cursor-pointer !px-4 !py-2 !text-[10px]">{preview ? "Change photo" : "Add profile photo"}</label>
                  <p className="mt-1.5 text-[11px] text-muted">JPG, PNG or WebP, up to 6 MB. Optional.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="au-name">Full name</label><input id="au-name" className={field} autoFocus required maxLength={80} placeholder="e.g. Aarav Sharma" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
                <div><label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="au-email">Email <span className="font-normal">(optional)</span></label><input id="au-email" className={field} type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
              </div>
              <fieldset className="space-y-3 rounded-2xl border border-line bg-white/60 p-4">
                <legend className="px-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Delivery address <span className="font-normal normal-case tracking-normal text-muted">(optional)</span></legend>
                <PlaceSearch onPick={fillPlace} />
                <input aria-label="Address line 1" className={field} placeholder="House / flat, street" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="address-line1" />
                <input aria-label="Address line 2" className={field} placeholder="Landmark (optional)" value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} autoComplete="address-line2" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input aria-label="City" className={field} placeholder="City" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} autoComplete="address-level2" />
                  <input aria-label="State" className={field} placeholder="State" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} autoComplete="address-level1" />
                  <input aria-label="Pincode" className={field} inputMode="numeric" placeholder="Pincode" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value.replace(/[^\w -]/g, "").slice(0, 10) })} autoComplete="postal-code" />
                  <input aria-label="Country" className={field} placeholder="Country" value={addr.country} onChange={(e) => setAddr({ ...addr, country: e.target.value })} autoComplete="country-name" />
                </div>
                {hasAddr && !addrOk && <p className="text-xs text-logo-red">Please fill street, city, state and pincode, or clear the address to skip it.</p>}
              </fieldset>
              <button className="btn-primary w-full" disabled={busy || !name.trim() || !addrOk}>{busy ? "Saving…" : "Save and continue"}</button>
              <button type="button" className="w-full text-xs text-muted underline underline-offset-4" onClick={close}>Skip for now</button>
            </form>
          ) : step === "phone" ? (
            <form onSubmit={send} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="au-phone">Mobile number</label>
                <div className="flex h-[3.4rem] items-stretch rounded-xl border border-line bg-white transition-colors duration-300 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20">
                  <CountryCodePicker inline value={dial} onChange={(d) => { setDial(d); setNational(""); }} />
                  <input id="au-phone" className="min-w-0 flex-1 rounded-r-xl bg-transparent px-4 text-base tracking-wide outline-none placeholder:tracking-normal" inputMode="numeric" autoFocus maxLength={india ? 10 : 13} placeholder={india ? "98765 43210" : "Mobile number"} value={national} onChange={(e) => setNational(e.target.value.replace(/\D/g, ""))} autoComplete="tel-national" />
                </div>
                <p className="mt-2 text-xs text-muted">{india ? "Enter your 10-digit Indian mobile number." : "Enter your number without the country code."}</p>
              </div>
              <button className="btn-primary w-full" disabled={busy || !validPhone}>{busy ? "Sending…" : "Send code"}</button>
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>We only use your number to sign you in and send order updates.</p>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-5">
              <p className="text-sm text-muted">Code sent to <b className="font-medium text-green">{dial} {national}</b>. <button type="button" className="underline underline-offset-4" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>Change</button></p>
              {devCode && <p className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-muted">Test mode: SMS is not connected. Your code is <b className="text-green">{devCode}</b>.</p>}
              <OtpInput value={code} onChange={setCode} />
              <button className="btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Verify and continue"}</button>
              <p className="text-center text-xs text-muted">Didn&apos;t get it? {wait > 0 ? <span>Resend in {wait}s</span> : <button type="button" className="font-medium text-green underline underline-offset-4" onClick={(e) => { setCode(""); void send(e as unknown as React.FormEvent); }}>Resend code</button>}</p>
            </form>
          )}
          <div id="recaptcha-container" />
          {error && <p role="alert" className="mt-4 rounded-xl border border-logo-red/30 bg-logo-red/5 px-3 py-2.5 text-sm leading-snug text-logo-red">{error}</p>}
        </div>
      </div>
      </div>
    </div>
  );
}

/** Six single-digit boxes; supports typing, backspace, arrow keys and pasting the whole code. */
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");
  const focus = (i: number) => refs.current[Math.max(0, Math.min(5, i))]?.focus();
  return (
    <div className="flex justify-between gap-2" role="group" aria-label="One-time code">
      {digits.map((d, i) => (
        <input
          key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1} autoFocus={i === 0}
          aria-label={`Digit ${i + 1}`}
          className="h-14 w-full min-w-0 rounded-xl border border-line bg-white text-center font-serif text-2xl outline-none transition-colors focus:border-gold focus:ring-2 focus:ring-gold/20"
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (!v) return;
            const next = (value.slice(0, i) + v + value.slice(i + 1)).slice(0, 6);
            onChange(next); focus(i + v.length);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") { e.preventDefault(); if (value[i]) onChange(value.slice(0, i) + value.slice(i + 1)); else { onChange(value.slice(0, Math.max(0, i - 1)) + value.slice(i)); focus(i - 1); } }
            else if (e.key === "ArrowLeft") focus(i - 1);
            else if (e.key === "ArrowRight") focus(i + 1);
          }}
          onPaste={(e) => { const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); if (t) { e.preventDefault(); onChange(t); focus(t.length); } }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
