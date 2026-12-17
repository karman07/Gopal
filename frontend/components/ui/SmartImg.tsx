"use client";
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

/** <img> with a shimmer placeholder until loaded, fade-in, and a retry once on error. */
export default function SmartImg({ className = "", onLoad, onError, alt = "", ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "done" | "error">("loading");
  const retried = useRef(false);

  // Image may already be complete before hydration (SSR HTML / cache), so onLoad never fires.
  useEffect(() => {
    const el = ref.current;
    if (el?.complete && el.naturalWidth > 0) setState("done");
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt={alt}
      decoding="async"
      {...rest}
      className={`${className} ${state === "loading" ? "img-shimmer" : state === "done" ? "img-fade" : ""}`}
      onLoad={(e) => { setState("done"); onLoad?.(e); }}
      onError={(e) => {
        const el = e.currentTarget;
        if (!retried.current && el.src) { retried.current = true; const s = el.src; el.src = ""; setTimeout(() => { el.src = s; }, 600); return; }
        setState("error"); onError?.(e);
      }}
    />
  );
}
