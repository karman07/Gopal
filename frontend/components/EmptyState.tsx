import Link from "next/link";
import type { ReactNode } from "react";

type Kind = "wishlist" | "orders" | "cart" | "signin";

const stroke = { fill: "none", stroke: "var(--c-green)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const gold = { fill: "none", stroke: "var(--c-gold)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Leaf({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M0 0c-9-3-14-11-13-20 9 1 15 8 13 20Z" {...stroke} fill="var(--c-green)" fillOpacity=".12" /><path d="M0 0c-3-7-6-12-10-17" {...stroke} strokeWidth={1.2} /></g>;
}

const ART: Record<Kind, ReactNode> = {
  signin: (
    <>
      <circle cx="100" cy="82" r="24" {...stroke} fill="var(--c-gold)" fillOpacity=".12" />
      <path d="M56 156c0-24 20-40 44-40s44 16 44 40" {...stroke} />
      <path d="M100 116v12" {...gold} />
      <Leaf x={126} y={66} r={30} s={0.9} /><Leaf x={74} y={64} r={-30} s={0.8} />
      <g {...gold} strokeWidth={1.4}><path d="M158 56v10M153 61h10" /><path d="M42 88v7M38.5 91.5h7" /></g>
    </>
  ),
  wishlist: (
    <>
      <path d="M100 150s-44-26-44-62a24 24 0 0 1 44-13 24 24 0 0 1 44 13c0 36-44 62-44 62Z" {...gold} strokeWidth={2} fill="var(--c-gold)" fillOpacity=".12" />
      <path d="M100 150v22" {...stroke} /><Leaf x={100} y={168} r={-20} /><Leaf x={100} y={160} r={35} s={0.9} />
      <path d="M72 82c0-9 7-15 15-15" {...gold} strokeWidth={1.4} />
      <g {...gold} strokeWidth={1.4}><path d="M152 52v10M147 57h10" /><path d="M46 70v7M42.5 73.5h7" /><path d="M160 112v6M157 115h6" /></g>
    </>
  ),
  orders: (
    <>
      <path d="M52 92 100 72l48 20v52l-48 20-48-20V92Z" {...stroke} fill="var(--c-gold)" fillOpacity=".1" />
      <path d="M52 92 100 112l48-20M100 112v52" {...stroke} />
      <path d="M76 82l48 20v14" {...gold} />
      <path d="M100 72V48" {...stroke} /><Leaf x={100} y={52} r={-10} s={1.15} /><Leaf x={100} y={60} r={40} s={0.95} />
      <g {...gold} strokeWidth={1.4}><path d="M156 52v10M151 57h10" /><path d="M44 62v7M40.5 65.5h7" /></g>
    </>
  ),
  cart: (
    <>
      <path d="M58 98h84l-9 54a8 8 0 0 1-8 7H75a8 8 0 0 1-8-7l-9-54Z" {...stroke} fill="var(--c-gold)" fillOpacity=".1" />
      <path d="M72 98c0-17 12-28 28-28s28 11 28 28" {...stroke} />
      <path d="M80 114v32M100 114v32M120 114v32" {...gold} strokeWidth={1.3} />
      <Leaf x={100} y={72} r={-15} s={1.1} /><Leaf x={100} y={76} r={38} s={0.9} />
      <g {...gold} strokeWidth={1.4}><path d="M156 62v10M151 67h10" /><path d="M44 78v7M40.5 81.5h7" /></g>
    </>
  ),
};

/** Friendly empty state: line illustration in the brand colours, a heading, one sentence and a clear next step. */
export default function EmptyState({ kind, title, text, href = "/products", cta = "Explore the collection", onClick, compact = false, children }: { kind: Kind; title: string; text: string; href?: string; cta?: string; onClick?: () => void; compact?: boolean; children?: ReactNode }) {
  return (
    <div className={`mx-auto flex max-w-md flex-col items-center px-4 text-center ${compact ? "py-8" : "py-12 md:py-20"}`}>
      <div className={`relative mb-6 grid place-items-center rounded-full bg-surface ${compact ? "size-36" : "size-44 md:size-52"}`}>
        <div aria-hidden className="absolute inset-3 rounded-full border border-dashed border-line" />
        <svg viewBox="0 0 200 200" className="relative size-full" role="img" aria-label="" aria-hidden="true">{ART[kind]}</svg>
      </div>
      <h2 className="font-serif text-3xl font-light md:text-4xl">{title}</h2>
      <p className="mt-3 text-sm font-light leading-relaxed text-muted md:text-base">{text}</p>
      {children}
      {href === "#" ? <button type="button" onClick={onClick} className="btn-primary mt-7">{cta}</button> : <Link href={href} onClick={onClick} className="btn-primary mt-7">{cta}</Link>}
    </div>
  );
}
