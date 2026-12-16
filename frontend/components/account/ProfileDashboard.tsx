"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import SmartImg from "@/components/ui/SmartImg";
import MyAppointments from "@/components/clinic/MyAppointments";
import { api } from "@/lib/client";
import { imgUrl, rupees } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { signOut } from "@/store/slices";
import OrdersList from "./OrdersList";
import ProfileView from "./ProfileView";
import WishlistView from "./WishlistView";

const TABS = [
  ["overview", "Overview"],
  ["orders", "My orders"],
  ["appointments", "My appointments"],
  ["wishlist", "Wishlist"],
  ["account", "Account & addresses"],
] as const;
type Tab = (typeof TABS)[number][0];

interface OrderLite { _id: string; number: string; status: string; total: number; createdAt: string; items: { name: string; packLabel: string; qty: number; image?: string }[] }
interface ApptLite { ref: string; date: string; slot: string; mode: string; status: string; doctor?: string }

const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const showPhone = (p?: string) => (!p ? "" : p.startsWith("+") ? p : `+91 ${p}`);

function Stat({ label, value, onClick }: { label: string; value: number | string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-2xl border border-line bg-white px-4 py-4 text-left transition-colors hover:border-gold">
      <span className="block font-serif text-3xl leading-none text-green">{value}</span>
      <span className="mt-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</span>
    </button>
  );
}

function Overview({ token, go }: { token: string; go: (t: Tab) => void }) {
  const wishlist = useAppSelector((s) => s.wishlist.ids.length);
  const [orders, setOrders] = useState<OrderLite[] | null>(null);
  const [appts, setAppts] = useState<ApptLite[] | null>(null);
  useEffect(() => {
    api<OrderLite[]>("/orders/mine", { token }).then(setOrders).catch(() => setOrders([]));
    api<ApptLite[]>("/appointments/mine", { token }).then(setAppts).catch(() => setAppts([]));
  }, [token]);

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = (appts ?? []).filter((a) => ["new", "confirmed"].includes(a.status) && a.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const last = orders?.[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Orders" value={orders?.length ?? "–"} onClick={() => go("orders")} />
        <Stat label="Appointments" value={appts?.length ?? "–"} onClick={() => go("appointments")} />
        <Stat label="Wishlist" value={wishlist} onClick={() => go("wishlist")} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5">
          <p className="eyebrow mb-3">Next appointment</p>
          {appts === null ? <div className="h-16 animate-pulse rounded-lg bg-surface" /> : upcoming ? (
            <>
              <p className="font-serif text-2xl">{day(upcoming.date)} · {upcoming.slot}</p>
              <p className="mt-1 text-sm text-muted">{upcoming.mode === "video" ? "Video call" : upcoming.mode === "clinic" ? "Clinic visit" : "Phone call"}{upcoming.doctor ? ` with ${upcoming.doctor}` : ""} · {upcoming.status === "confirmed" ? "Confirmed" : "Awaiting confirmation"}</p>
              <button type="button" onClick={() => go("appointments")} className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">View details and updates →</button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">No upcoming appointments.</p>
              <Link href="/consultation" className="btn-secondary mt-4 inline-flex !px-4 !py-2 !text-[10px]">Book a consultation</Link>
            </>
          )}
        </section>

        <section className="card p-5">
          <p className="eyebrow mb-3">Latest order</p>
          {orders === null ? <div className="h-16 animate-pulse rounded-lg bg-surface" /> : last ? (
            <>
              <p className="font-serif text-2xl">{last.number}</p>
              <p className="mt-1 text-sm text-muted">{new Date(last.createdAt).toLocaleDateString("en-IN")} · {rupees(last.total)} · <span className="capitalize">{last.status.replace("_", " ")}</span></p>
              <button type="button" onClick={() => go("orders")} className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold">View all orders →</button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">You have not placed an order yet.</p>
              <Link href="/products" className="btn-secondary mt-4 inline-flex !px-4 !py-2 !text-[10px]">Start shopping</Link>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

/** Profile hub: orders, appointments, wishlist and account details in one place. */
export default function ProfileDashboard({ token }: { token: string }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const sp = useSearchParams();
  const user = useAppSelector((s) => s.auth.user)!;
  const current = (TABS.find(([k]) => k === sp.get("tab"))?.[0] ?? "overview") as Tab;
  const go = (t: Tab) => { router.replace(t === "overview" ? "/profile" : `/profile?tab=${t}`, { scroll: false }); };
  const src = imgUrl(user.avatar);
  const initial = (user.name ?? user.phone ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="card flex items-center gap-4 p-5 lg:flex-col lg:text-center">
          {src
            ? <SmartImg src={src} alt="Your profile picture" width={88} height={88} className="size-16 rounded-full border border-line object-cover lg:size-24" />
            : <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-green font-serif text-3xl text-cream lg:size-24 lg:text-4xl">{initial}</span>}
          <div className="min-w-0">
            <p className="truncate font-serif text-2xl leading-tight">{user.name || "Welcome"}</p>
            <p className="truncate text-sm text-muted">{showPhone(user.phone)}</p>
            {user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          </div>
        </div>
        <nav aria-label="Profile sections" className="card -mx-1 flex gap-1 overflow-x-auto p-2 lg:mx-0 lg:flex-col">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => go(k)} aria-current={current === k ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-sm transition-colors ${current === k ? "bg-green text-cream" : "hover:bg-surface"}`}>{l}</button>
          ))}
          <button type="button" onClick={() => { dispatch(signOut()); router.push("/"); }} className="shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-sm text-logo-red transition-colors hover:bg-surface">Sign out</button>
        </nav>
      </aside>

      <div className="min-w-0">
        <h1 className="mb-6 font-serif text-3xl md:text-4xl">{TABS.find(([k]) => k === current)![1]}</h1>
        {current === "overview" && <Overview token={token} go={go} />}
        {current === "orders" && <OrdersList token={token} />}
        {current === "appointments" && <MyAppointments />}
        {current === "wishlist" && <WishlistView token={token} />}
        {current === "account" && <ProfileView token={token} />}
      </div>
    </div>
  );
}
