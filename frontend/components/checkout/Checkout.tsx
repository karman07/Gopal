"use client";

import EmptyState from "@/components/EmptyState";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ProductImage from "@/components/shop/ProductImage";
import { rupees } from "@/lib/types";
import { api } from "@/lib/client";
import { selectSubtotal, useAppDispatch, useAppSelector } from "@/store/hooks";
import { track } from "@/lib/track";
import { clearCart, openAuth, updateUser } from "@/store/slices";

interface Quote { subtotal: number; discount: number; delivery: number; distanceKm?: number | null; total: number }
type CashfreeInstance = { checkout(o: { paymentSessionId: string; redirectTarget?: string }): Promise<{ error?: { message?: string }; paymentDetails?: unknown; redirect?: boolean }> };
declare global { interface Window { Cashfree?: (o: { mode: "production" | "sandbox" }) => CashfreeInstance } }

function loadCashfree() {
  return new Promise<boolean>((resolve) => {
    if (window.Cashfree) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition-colors duration-500 focus:border-gold";

export default function Checkout() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { items, hydrated } = useAppSelector((s) => s.cart);
  const { token, user, hydrated: authReady } = useAppSelector((s) => s.auth);
  const subtotal = useAppSelector(selectSubtotal);
  const [step, setStep] = useState<1 | 2>(1);
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = (user?.addresses?.[0] ?? {}) as Record<string, string>;
  const [form, setForm] = useState({ name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "" });

  useEffect(() => {
    setForm((f) => ({ name: f.name || user?.name || saved.name || "", email: f.email || user?.email || saved.email || "", phone: f.phone || user?.phone || "", line1: f.line1 || saved.line1 || "", line2: f.line2 || saved.line2 || "", city: f.city || saved.city || "", state: f.state || saved.state || "", pincode: f.pincode || saved.pincode || "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const lines = useMemo(() => items.map((i) => ({ productId: i.productId, packLabel: i.packLabel, qty: i.qty })), [items]);
  const pincode = /^\d{6}$/.test(form.pincode) ? form.pincode : undefined;

  // server-side quote: coupon, delivery by pincode, rounded total
  useEffect(() => {
    if (!hydrated || !lines.length) return;
    let live = true;
    api<Quote>("/cart/quote", { body: { items: lines, pincode, couponCode: applied || undefined } })
      .then((q) => { if (live) { setQuote(q); setError(""); } })
      .catch((e) => { if (live) setError((e as Error).message); });
    return () => { live = false; };
  }, [lines, pincode, applied, hydrated]);

  async function applyCoupon() {
    setCouponMsg("");
    try {
      const q = await api<Quote>("/cart/quote", { body: { items: lines, pincode, couponCode: coupon } });
      setApplied(coupon.toUpperCase()); setQuote(q);
      track({ type: "event", name: "coupon_applied" });
      setCouponMsg(`Coupon applied. You save ${rupees(q.discount)}.`);
    } catch (e) { setApplied(""); setCouponMsg((e as Error).message); }
  }

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return void dispatch(openAuth());
    track({ type: "event", name: "payment_started" });
    setBusy(true); setError("");
    try {
      const res = await api<{ order: { _id: string; number: string }; payment: { sessionId: string; mode: "production" | "sandbox" } }>("/orders", {
        token, body: { items: lines, couponCode: applied || undefined, address: { ...form, line2: form.line2 || undefined } },
      });
      dispatch(updateUser({ ...user!, name: form.name, email: form.email }));
      if (!(await loadCashfree()) || !window.Cashfree) throw new Error("Could not load the payment window. Please try again.");
      const result = await window.Cashfree({ mode: res.payment.mode }).checkout({ paymentSessionId: res.payment.sessionId, redirectTarget: "_modal" });
      // ask the server whether it was really paid; it checks with Cashfree directly
      const o = await api<{ payment?: { status: string } }>(`/orders/${res.order._id}/verify-payment`, { token, body: {} }).catch(() => null);
      if (o?.payment?.status === "paid") { dispatch(clearCart()); router.push(`/order-success/${res.order._id}`); return; }
      setBusy(false);
      setError(result?.error?.message ? `Payment was not completed: ${result.error.message}` : "Payment was not completed. You can try again from My orders or place the order again.");
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  if (!hydrated || !authReady) return <div className="h-80 animate-pulse rounded-2xl bg-surface" />;
  if (!items.length) return <EmptyState kind="cart" title="Your cart is empty" text="Add a few herbs, oils or churnas and they will wait for you here." cta="Shop now" />;

  // delivery depends on the pincode, so it is only added once a valid pincode is known
  const totals = quote
    ? { ...quote, delivery: pincode ? quote.delivery : 0, total: pincode ? quote.total : quote.subtotal - quote.discount }
    : { subtotal, discount: 0, delivery: 0, total: subtotal };
  return (
    <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <ol className="mb-8 flex gap-6 text-[11px] font-semibold uppercase tracking-[0.2em]" aria-label="Checkout steps">
          <li className={step === 1 ? "text-green" : "text-muted"}>1 · Review</li>
          <li className={step === 2 ? "text-green" : "text-muted"}>2 · Details &amp; pay</li>
        </ol>

        {step === 1 ? (
          <div className="space-y-8">
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface px-5">
              {items.map((i) => (
                <li key={`${i.productId}:${i.packLabel}`} className="flex items-center gap-4 py-4">
                  <div className="size-16 shrink-0 overflow-hidden rounded-xl border border-line bg-cream"><ProductImage src={i.image} alt={i.name} className="size-full p-1.5" /></div>
                  <div className="flex-1"><p className="font-serif text-lg leading-tight">{i.name}</p><p className="text-xs text-muted">{i.packLabel} × {i.qty}</p></div>
                  <span className="text-sm font-medium">{rupees(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div>
              <label className="eyebrow mb-2" htmlFor="coupon">Coupon</label>
              <div className="flex gap-2">
                <input id="coupon" className={field} placeholder="Enter code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
                <button type="button" className="btn-secondary" disabled={!coupon} onClick={applyCoupon}>Apply</button>
              </div>
              {couponMsg && <p className="mt-2 text-xs text-muted" role="status">{couponMsg}</p>}
            </div>
            <button className="btn-primary w-full md:w-auto" onClick={() => (token ? setStep(2) : dispatch(openAuth()))}>
              {token ? "Continue to details" : "Sign in to continue"}
            </button>
          </div>
        ) : (
          <form onSubmit={pay} className="grid gap-4 sm:grid-cols-2">
            <input required className={field} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            <input required type="email" className={field} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
            <input required className={`${field} sm:col-span-2`} placeholder="Mobile number" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} autoComplete="tel" />
            <input required className={`${field} sm:col-span-2`} placeholder="Address line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} autoComplete="address-line1" />
            <input className={`${field} sm:col-span-2`} placeholder="Address line 2 (optional)" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} autoComplete="address-line2" />
            <input required className={field} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} autoComplete="address-level2" />
            <input required className={field} placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} autoComplete="address-level1" />
            <input required className={field} placeholder="Pincode" inputMode="numeric" maxLength={6} pattern="\d{6}" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })} autoComplete="postal-code" />
            <div className="flex items-center gap-4 sm:col-span-2">
              <button type="button" className="text-xs text-muted underline" onClick={() => setStep(1)}>Back</button>
              <button className="btn-primary flex-1" disabled={busy || !!error}>{busy ? "Processing…" : `Pay ${rupees(totals.total)}`}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-logo-red">{error}</p>}
      </div>

      <aside className="card h-fit space-y-3 p-6">
        <h2 className="font-serif text-2xl">Summary</h2>
        <Row label="Subtotal" value={rupees(totals.subtotal)} />
        {totals.discount > 0 && <Row label={`Discount${applied ? ` (${applied})` : ""}`} value={`− ${rupees(totals.discount)}`} />}
        <Row label={pincode && quote?.distanceKm != null ? `Delivery (about ${quote.distanceKm} km)` : "Delivery"} value={!pincode ? "Calculated at next step" : totals.delivery === 0 ? "Free" : rupees(totals.delivery)} />
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">Total</span>
          <span className="font-serif text-3xl">{rupees(totals.total)}</span>
        </div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Inc. all taxes</p>
      </aside>
    </div>
  );
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between text-sm"><span className="text-muted">{label}</span><span>{value}</span></div>
);
