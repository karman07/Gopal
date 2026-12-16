"use client";
import SmartImg from "@/components/ui/SmartImg";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import SearchOverlay from "@/components/nav/SearchOverlay";
import { useNavData } from "@/components/nav/navData";
import { imgUrl, rupees } from "@/lib/types";
import { selectCount, useAppDispatch, useAppSelector } from "@/store/hooks";
import { openAuth, openCart, signOut } from "@/store/slices";

type Menu = "shop" | "concern" | "disease" | null;
const link = "text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 hover:text-gold";
const Chevron = ({ open }: { open?: boolean }) => (
  <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const [acc, setAcc] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [acct, setAcct] = useState(false);
  const acctRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const count = useAppSelector(selectCount);
  const wishCount = useAppSelector((s) => s.wishlist.ids.length);
  const user = useAppSelector((s) => s.auth.user);
  const nav = useNavData();
  const closeSearch = useCallback(() => setSearch(false), []);

  useEffect(() => { setOpen(false); setMenu(null); setSearch(false); setAcct(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; };
  }, [open]);
  useEffect(() => {
    if (!acct) return;
    const away = (e: MouseEvent) => { if (!acctRef.current?.contains(e.target as Node)) setAcct(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setAcct(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", key); };
  }, [acct]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);

  const show = (m: Menu) => { clearTimeout(closeTimer.current); setMenu(m); };
  const hide = () => { clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => setMenu(null), 150); };
  const cats = nav?.categories ?? [];
  const cons = nav?.concerns ?? [];
  const byLetter = Object.entries(
    [...(nav?.diseases ?? [])].sort((a, b) => a.name.localeCompare(b.name)).reduce<Record<string, typeof cons>>((m, d) => { (m[d.name[0].toUpperCase()] ??= []).push(d); return m; }, {}),
  );

  const trigger = (m: Exclude<Menu, null>, label: string) => (
    <div onMouseEnter={() => show(m)} onMouseLeave={hide} className="flex h-full items-center">
      <button type="button" aria-expanded={menu === m} aria-haspopup="true" onClick={() => setMenu(menu === m ? null : m)} onFocus={() => show(m)} className={`${link} inline-flex items-center gap-1.5 ${menu === m ? "text-gold" : ""}`}>
        {label}<Chevron open={menu === m} />
      </button>
    </div>
  );

  return (
    <header className={`sticky top-0 z-40 border-b transition-colors duration-500 ${scrolled || menu ? "border-line bg-cream/95 backdrop-blur" : "border-transparent bg-cream"}`} onMouseLeave={hide}>
      <div className="container-x flex h-16 items-center justify-between gap-6 md:h-20">
        <button type="button" className="-ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" size={22} /></button>
        <Logo height={40} />

        <nav className="hidden h-full items-center gap-7 lg:flex xl:gap-9" aria-label="Main">
          <Link href="/" className={link}>Home</Link>
          {trigger("shop", "Shop")}
          {trigger("concern", "Health Concerns")}
          {trigger("disease", "Diseases A–Z")}
          <Link href="/consultation" className={link}>Consult a Doctor</Link>
          <Link href="/blog" className={link}>Journal</Link>
          <Link href="/about" className={link}>About</Link>
          <Link href="/contact" className={link}>Contact</Link>
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" aria-label="Search" onClick={() => { setMenu(null); setSearch(true); }} className="p-2 transition-colors duration-300 hover:text-gold"><Icon name="search" /></button>
          <Link href="/wishlist" aria-label="Wishlist" className="relative hidden p-2 transition-colors duration-300 hover:text-gold md:block">
            <Icon name="heart" />
            {wishCount > 0 && <span className="absolute right-0 top-0 grid min-w-4 place-items-center rounded-full bg-logo-red px-1 text-[9px] font-semibold text-white">{wishCount}</span>}
          </Link>
          <div ref={acctRef} className="relative hidden md:block">
            <button type="button" aria-label={user ? "Account menu" : "Sign in"} aria-haspopup={user ? "menu" : undefined} aria-expanded={user ? acct : undefined}
              onClick={() => { if (!user) dispatch(openAuth()); else { setMenu(null); setAcct((o) => !o); } }}
              className={`flex items-center gap-1.5 p-2 transition-colors duration-300 hover:text-gold ${acct ? "text-gold" : ""}`}>
              {user?.avatar
                // eslint-disable-next-line @next/next/no-img-element
                ? <SmartImg src={imgUrl(user.avatar)} alt="" className="size-6 rounded-full object-cover" />
                : user?.name ? <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-green text-[11px] font-semibold text-cream">{user.name.trim().charAt(0).toUpperCase()}</span>
                : <Icon name="user" />}
              {user && <Chevron open={acct} />}
            </button>
            {user && (
              <div role="menu" aria-label="Account" className={`absolute right-0 top-full z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-18px_rgba(0,0,0,0.35)] transition-all duration-200 ${acct ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"}`}>
                <div className="border-b border-line bg-surface px-4 py-3">
                  <p className="truncate font-serif text-lg leading-tight">{user.name || "Welcome"}</p>
                  <p className="truncate text-xs text-muted">{user.email || user.phone}</p>
                </div>
                <ul className="py-1.5 text-sm">
                  {([["My account", "/profile"], ["My orders", "/profile?tab=orders"], ["My appointments", "/profile?tab=appointments"], ["Wishlist", "/profile?tab=wishlist"], ["Account & addresses", "/profile?tab=account"]] as const).map(([l, h]) => (
                    <li key={h} role="none"><Link role="menuitem" href={h} onClick={() => setAcct(false)} className="block px-4 py-2.5 transition-colors hover:bg-surface hover:text-green">{l}</Link></li>
                  ))}
                  <li role="none" className="mt-1.5 border-t border-line"><button role="menuitem" type="button" onClick={() => { setAcct(false); dispatch(signOut()); }} className="block w-full px-4 py-2.5 text-left text-logo-red transition-colors hover:bg-surface">Sign out</button></li>
                </ul>
              </div>
            )}
          </div>
          <button type="button" aria-label={`Cart, ${count} items`} onClick={() => dispatch(openCart())} className="relative p-2 transition-colors duration-300 hover:text-gold">
            <Icon name="cart" />
            {count > 0 && <span className="absolute right-0 top-0 grid min-w-4 place-items-center rounded-full bg-logo-red px-1 text-[9px] font-semibold text-white">{count}</span>}
          </button>
        </div>
      </div>

      {/* Desktop mega menus */}
      <div onMouseEnter={() => menu && show(menu)} onMouseLeave={hide} className={`absolute inset-x-0 top-full hidden border-b border-line bg-cream shadow-[0_24px_40px_-24px_rgba(0,0,0,0.25)] transition-all duration-200 lg:block ${menu ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"}`}>
        {menu === "shop" && (
          <div className="container-x grid grid-cols-12 gap-10 py-8">
            <div className="col-span-4">
              <p className="eyebrow mb-4">Shop by category</p>
              <ul className="space-y-1">
                {cats.map((c) => <li key={c.slug}><Link href={`/products?category=${c.slug}`} className="block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-surface hover:text-green">{c.name}</Link></li>)}
                <li><Link href="/products" className="mt-2 block px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">View all products →</Link></li>
              </ul>
            </div>
            <div className="col-span-3">
              <p className="eyebrow mb-4">Shop by dosha</p>
              <ul className="space-y-1">
                {["Vata", "Pitta", "Kapha"].map((d) => <li key={d}><Link href={`/products?dosha=${d.toLowerCase()}`} className="block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-surface hover:text-green">{d}</Link></li>)}
                <li><Link href="/dosha-quiz" className="block rounded-lg px-3 py-2 text-sm text-gold transition-colors hover:bg-surface">Take the dosha quiz</Link></li>
              </ul>
            </div>
            <div className="col-span-5">
              <p className="eyebrow mb-4">Best sellers</p>
              <ul className="grid grid-cols-3 gap-4">
                {(nav?.featured ?? []).map((p) => (
                  <li key={p._id}>
                    <Link href={`/products/${p.slug}`} className="group block">
                      <span className="block aspect-square overflow-hidden rounded-xl bg-surface">{p.images?.[0] && <SmartImg src={imgUrl(p.images[0])} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />}</span>
                      <span className="mt-2 block truncate text-sm">{p.name}</span>
                      <span className="text-xs text-muted">from {rupees(p.minPrice)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {menu === "concern" && (
          <div className="container-x py-8">
            <div className="mb-4 flex items-baseline justify-between"><p className="eyebrow">Shop by health concern</p><Link href="/diseases" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">See all diseases →</Link></div>
            <ul className="grid grid-cols-3 gap-3 xl:grid-cols-4">
              {cons.map((c) => (
                <li key={c.slug}>
                  <Link href={`/products?concern=${c.slug}`} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface">
                    <span className="size-12 shrink-0 overflow-hidden rounded-full border border-line bg-surface">{c.image && <SmartImg src={imgUrl(c.image)} alt="" loading="lazy" className="size-full object-cover" />}</span>
                    <span className="text-sm">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {menu === "disease" && (
          <div className="container-x py-8">
            <div className="mb-4 flex items-baseline justify-between"><p className="eyebrow">Diseases A–Z</p><Link href="/diseases" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Browse full directory →</Link></div>
            <div className="max-h-[60vh] columns-3 gap-8 overflow-y-auto xl:columns-4">
              {byLetter.map(([letter, items]) => (
                <div key={letter} className="mb-4 break-inside-avoid">
                  <p className="font-serif text-xl text-gold">{letter}</p>
                  <ul>{items.map((d) => <li key={d.slug}><Link href={`/diseases/${d.slug}`} className="block rounded-lg px-2 py-1 text-sm transition-colors hover:bg-surface hover:text-green">{d.name}</Link></li>)}</ul>
                </div>
              ))}
              {byLetter.length === 0 && <p className="text-sm text-muted">Loading…</p>}
            </div>
          </div>
        )}
      </div>

      <SearchOverlay open={search} onClose={closeSearch} />

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-green-deep/50 transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
        <aside className={`absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-cream px-6 py-5 transition-transform duration-500 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-6 flex items-center justify-between">
            <Logo height={36} />
            <button type="button" className="p-2" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" size={22} /></button>
          </div>
          <nav className="flex flex-col" aria-label="Mobile">
            <Link href="/" className="border-b border-line py-4 font-serif text-2xl">Home</Link>
            {([["shop", "Shop", cats.map((c) => [c.name, `/products?category=${c.slug}`] as const)], ["concern", "Health Concerns", cons.map((c) => [c.name, `/products?concern=${c.slug}`] as const)]] as const).map(([k, label, items]) => (
              <div key={k} className="border-b border-line">
                <button type="button" aria-expanded={acc === k} onClick={() => setAcc(acc === k ? null : k)} className="flex w-full items-center justify-between py-4 font-serif text-2xl">{label}<Chevron open={acc === k} /></button>
                {acc === k && (
                  <ul className="pb-3 pl-2">
                    {k === "shop" && <li><Link href="/products" className="block py-2 text-sm font-semibold text-green">All products</Link></li>}
                    {items.map(([n, h]) => <li key={h}><Link href={h} className="block py-2 text-sm text-muted">{n}</Link></li>)}
                  </ul>
                )}
              </div>
            ))}
            {[["Diseases A–Z", "/diseases"], ["Consult a Doctor", "/consultation"], ["My orders", "/profile?tab=orders"], ["My appointments", "/profile?tab=appointments"], ["My account", "/profile"], ["Journal", "/blog"], ["About", "/about"], ["Contact", "/contact"], ["Wishlist", "/wishlist"]].map(([l, h]) => (
              <Link key={h} href={h} className="border-b border-line py-4 font-serif text-2xl">{l}</Link>
            ))}
          </nav>
        </aside>
      </div>
    </header>
  );
}
