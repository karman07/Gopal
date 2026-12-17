"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Thin top bar: shows only if the page or its images take longer than ~400ms; also on in-app link clicks. */
export default function PageProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [pct, setPct] = useState(0);
  const [on, setOn] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const trickle = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (trickle.current) clearInterval(trickle.current);
    trickle.current = null;
    setPct(100);
    timers.current.push(setTimeout(() => { setOn(false); setPct(0); }, 350));
  };
  const start = () => {
    timers.current.forEach(clearTimeout); timers.current = [];
    if (trickle.current) clearInterval(trickle.current);
    setOn(true); setPct(8);
    trickle.current = setInterval(() => setPct((p) => (p < 90 ? p + (90 - p) * 0.08 : p)), 200);
    timers.current.push(setTimeout(() => { if (trickle.current) stop(); }, 20000));
  };

  // route change finished
  useEffect(() => { if (on) stop(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pathname, search]);

  // link clicks start the bar
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a") as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || a.target === "_blank") return;
      const u = new URL(a.href, location.href);
      if (u.origin === location.origin && (u.pathname !== location.pathname || u.search !== location.search)) start();
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);

  // initial / slow image loading
  useEffect(() => {
    let done = false;
    const pending = () => Array.from(document.images).filter((i) => !i.complete).length;
    const delay = setTimeout(() => { if (!done && pending() > 0) start(); }, 400);
    const check = setInterval(() => {
      if (pending() === 0) { clearInterval(check); clearTimeout(delay); done = true; if (trickle.current) stop(); }
    }, 300);
    const hard = setTimeout(() => { clearInterval(check); if (trickle.current) stop(); }, 15000);
    return () => { clearTimeout(delay); clearInterval(check); clearTimeout(hard); };
  }, []);

  useEffect(() => () => { timers.current.forEach(clearTimeout); if (trickle.current) clearInterval(trickle.current); }, []);

  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}>
      <div className="h-full bg-gradient-to-r from-gold via-green to-gold shadow-[0_0_8px_rgba(184,134,11,.6)] transition-[width] duration-200 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}
