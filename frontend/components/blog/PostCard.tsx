import Link from "next/link";
import Art from "@/components/Art";
import { ArrowRight, Calendar, Clock } from "@/components/Icons";
import { imgUrl, type Post } from "@/lib/types";

export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

export function PostMeta({ p, className = "" }: { p: Post; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] uppercase tracking-[0.16em] text-muted ${className}`}>
      {p.publishedAt && <span className="inline-flex items-center gap-1.5"><Calendar size={14} />{fmtDate(p.publishedAt)}</span>}
      {p.readMins ? <span className="inline-flex items-center gap-1.5"><Clock size={14} />{p.readMins} min read</span> : null}
    </p>
  );
}

/** Whole card is one link (one tab stop); the "Read article" label is the visible affordance. */
export function PostCard({ p, i = 0 }: { p: Post; i?: number }) {
  return (
    <Link href={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-500 hover:-translate-y-1 hover:border-gold hover:shadow-[0_18px_40px_-24px_rgba(31,58,43,0.45)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
        <Art tone={(["gold", "farm", "prepare", "bottle"] as const)[i % 4]} src={imgUrl(p.cover)} alt="" className="size-full transition-transform duration-[1600ms] group-hover:scale-[1.05]" />
      </div>
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <PostMeta p={p} />
        <h3 className="mt-3 font-serif text-[1.45rem] leading-snug text-green md:text-2xl">{p.title}</h3>
        {p.excerpt && <p className="mt-2 line-clamp-3 text-sm font-light leading-relaxed text-muted">{p.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-green">
          Read article <ArrowRight size={16} className="transition-transform duration-500 group-hover:translate-x-1.5" />
        </span>
      </div>
    </Link>
  );
}

/** Large lead story for the first post. */
export function FeaturedPost({ p }: { p: Post }) {
  return (
    <Link href={`/blog/${p.slug}`} className="group grid overflow-hidden rounded-3xl border border-line bg-white transition-all duration-500 hover:border-gold hover:shadow-[0_24px_50px_-28px_rgba(31,58,43,0.5)] md:grid-cols-[1.25fr_1fr]">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface md:aspect-auto md:min-h-[22rem]">
        <Art tone="gold" src={imgUrl(p.cover)} alt="" className="absolute inset-0 size-full transition-transform duration-[1800ms] group-hover:scale-[1.04]" />
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <span className="mb-3 inline-flex w-fit rounded-full bg-gold/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">Latest article</span>
        <PostMeta p={p} />
        <h2 className="mt-3 font-serif text-3xl leading-tight text-green md:text-[2.6rem]">{p.title}</h2>
        {p.excerpt && <p className="mt-4 text-sm font-light leading-relaxed text-muted md:text-base">{p.excerpt}</p>}
        <span className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-green px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-cream transition-colors duration-500 group-hover:bg-gold">
          Read article <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );
}
