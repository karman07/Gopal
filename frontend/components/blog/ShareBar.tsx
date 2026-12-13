"use client";

import { useState } from "react";
import { Facebook, LinkIcon, Mail, XSocial, Check } from "@/components/Icons";

export default function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => (typeof window === "undefined" ? "" : window.location.href);
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  const btn = "grid size-10 place-items-center rounded-full border border-line text-green transition-colors duration-300 hover:border-green hover:bg-green hover:text-cream";
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Share this article">
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Share</span>
      <button type="button" className={btn} aria-label="Share on Facebook" onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}><Facebook size={17} /></button>
      <button type="button" className={btn} aria-label="Share on X" onClick={() => open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url())}&text=${encodeURIComponent(title)}`)}><XSocial size={15} /></button>
      <a className={btn} aria-label="Share by email" href={`mailto:?subject=${encodeURIComponent(title)}`} onClick={(e) => { e.currentTarget.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url())}`; }}><Mail size={17} /></a>
      <button type="button" className={btn} aria-label={copied ? "Link copied" : "Copy link"} onClick={async () => { try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } }}>
        {copied ? <Check size={17} /> : <LinkIcon size={17} />}
      </button>
      <span role="status" className="text-xs text-muted">{copied ? "Link copied" : ""}</span>
    </div>
  );
}
