"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Keeps the scroll position when an option changes the URL but not the page (filters, sorting,
 * tabs, category chips). Without it the content is swapped for a shorter placeholder while it loads,
 * the page shrinks, and the browser drops the visitor at the footer or the top.
 * Links marked with data-scroll-top (such as pagination) opt out and scroll to the top as usual.
 */
export default function ScrollKeeper() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const saved = useRef<{ y: number; path: string } | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const skipUntil = useRef(0);

  // remember the position right before a same-page navigation starts
  useEffect(() => {
    const remember = () => {
      if (saved.current || performance.now() < skipUntil.current) return;
      saved.current = { y: window.scrollY, path: location.pathname };
      // keep the page as tall as it was while the new content loads, so the position stays valid
      document.body.style.minHeight = `${document.documentElement.scrollHeight}px`;
      // safety: never leave the page locked if the navigation is cancelled
      setTimeout(() => { if (saved.current && !stop.current) { saved.current = null; document.body.style.minHeight = ""; } }, 8000);
    };
    const samePage = (url: string | URL | null | undefined) => {
      if (!url) return false;
      const u = new URL(String(url), location.href);
      return u.origin === location.origin && u.pathname === location.pathname && u.search !== location.search;
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest?.("a") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      if (a.hasAttribute("data-scroll-top")) { skipUntil.current = performance.now() + 2000; return; }
      if (samePage(a.href)) remember();
    };
    document.addEventListener("click", onClick, true);

    // router.push / router.replace from filters and tabs
    const { pushState, replaceState } = history;
    history.pushState = function (...args: Parameters<History["pushState"]>) { if (samePage(args[2])) remember(); return pushState.apply(this, args); };
    history.replaceState = function (...args: Parameters<History["replaceState"]>) { if (samePage(args[2])) remember(); return replaceState.apply(this, args); };
    return () => { document.removeEventListener("click", onClick, true); history.pushState = pushState; history.replaceState = replaceState; };
  }, []);

  // after the URL changed, put the visitor back where they were
  useEffect(() => {
    const s = saved.current;
    if (!s) return;
    if (s.path !== pathname) { saved.current = null; document.body.style.minHeight = ""; return; }
    let raf = 0;
    const began = performance.now();
    const release = () => {
      cancelAnimationFrame(raf);
      ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => window.removeEventListener(t, release));
      document.body.style.minHeight = "";
      saved.current = null;
      stop.current = null;
    };
    stop.current?.();
    stop.current = release;
    // the visitor taking over (scrolling or clicking) ends the restore immediately
    ["wheel", "touchstart", "keydown", "mousedown"].forEach((t) => window.addEventListener(t, release, { passive: true, once: true }));
    const tick = () => {
      if (Math.abs(window.scrollY - s.y) > 1) window.scrollTo({ top: s.y, behavior: "instant" as ScrollBehavior });
      if (performance.now() - began < 1800) raf = requestAnimationFrame(tick);
      else release();
    };
    tick();
    return () => { /* a newer navigation replaces this one through stop.current */ };
  }, [pathname, search]);

  return null;
}
