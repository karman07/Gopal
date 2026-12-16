"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { FRONTEND_URL, NAV_GROUPS } from "@/app/constants";
import { useAuth } from "./AuthProvider";
import AdminAssistant from "@/components/AdminAssistant";
import Icon from "./Icon";

function Breadcrumbs({ path }: { path: string }) {
  const hit = NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title }))).find((i) => (i.href === "/" ? path === "/" : path.startsWith(i.href)));
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
      <Link href="/" className="grid size-7 place-items-center rounded-lg hover:bg-surface-2 hover:text-green" aria-label="Dashboard"><Icon name="home" size={16} /></Link>
      {hit && hit.href !== "/" && (
        <>
          <Icon name="chevron" size={14} className="opacity-50" />
          <span>{hit.group}</span>
          <Icon name="chevron" size={14} className="opacity-50" />
          <span className="font-medium text-green" aria-current="page">{hit.label}</span>
        </>
      )}
      {(!hit || hit.href === "/") && (<><Icon name="chevron" size={14} className="opacity-50" /><span className="font-medium text-green" aria-current="page">Dashboard</span></>)}
    </nav>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const { user, token, ready, can, logout } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [newAppts, setNewAppts] = useState(0);
  // Appointment alerts: poll the count of unconfirmed requests; show it as a badge and in the tab title.
  useEffect(() => {
    if (!token) return;
    let live = true;
    const tick = () => api("/admin/appointments/summary", { token }).then((r) => live && setNewAppts((r.new ?? 0) + (r.requests ?? 0))).catch(() => undefined);
    tick();
    const t = setInterval(tick, 30000);
    return () => { live = false; clearInterval(t); };
  }, [token, path]);
  useEffect(() => { document.title = newAppts ? `(${newAppts}) Gopal Admin` : "Gopal Admin"; }, [newAppts]);
  if (!ready || !token) return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading…</div>;

  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((n) => can(n.perm)) })).filter((g) => g.items.length);
  const initial = (user?.name ?? user?.email ?? "A").trim().charAt(0).toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col bg-green-deep text-cream/80">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <Image src="/brand/gopal-logo-cream.png" alt="Gopal" width={88} height={50} className="h-9 w-auto" priority />
        <span className="rounded-md bg-gold/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold">Owner</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
        {groups.map((g) => (
          <div key={g.title} className="mb-5">
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-cream/40">{g.title}</p>
            <ul className="space-y-0.5">
              {g.items.map((n) => {
                const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
                return (
                  <li key={n.href}>
                    <Link href={n.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-colors duration-200 ${active ? "bg-white/12 font-medium text-white" : "hover:bg-white/6 hover:text-white"}`}>
                      {active && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold" />}
                      <Icon name={n.icon} size={18} className={active ? "text-gold" : "text-cream/60 group-hover:text-cream"} />
                      {n.label}
                      {n.href === "/appointments" && newAppts > 0 && <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-logo-red px-1.5 text-[10px] font-semibold text-white">{newAppts}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/6 p-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-serif text-lg text-green-deep">{initial}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white">{user?.name ?? "Admin"}</p>
            <p className="truncate text-[11px] capitalize text-cream/50">{user?.role === "admin" ? "Owner" : user?.role}</p>
          </div>
          <button onClick={logout} aria-label="Sign out" title="Sign out" className="grid size-8 place-items-center rounded-lg text-cream/60 hover:bg-white/10 hover:text-white"><Icon name="logout" size={17} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* fixed desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 md:block">{sidebar}</aside>
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-cream/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-2">
            <button className="grid size-9 place-items-center rounded-lg hover:bg-surface-2 md:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" /></button>
            <Breadcrumbs path={path} />
          </div>
          <Link href="/appointments" className={`ml-auto mr-2 inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium ${newAppts ? "border-logo-red bg-logo-red/10 text-logo-red" : "border-line bg-white"}`} aria-label={`${newAppts} new appointment requests`}>
            <Icon name="calendar" size={14} />{newAppts > 0 ? `${newAppts} new` : <span className="hidden sm:inline">Appointments</span>}
          </Link>
          <a href={FRONTEND_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium hover:border-gold">
            <Icon name="external" size={14} /> <span className="hidden sm:inline">View store</span>
          </a>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 md:p-8">{children}</main>
        <AdminAssistant />
      </div>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-green-deep/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw]">
            <button className="absolute right-3 top-4 z-10 grid size-8 place-items-center rounded-lg text-cream hover:bg-white/10" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" /></button>
            {sidebar}
          </aside>
        </div>
      )}
    </div>
  );
}
