import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Art from "@/components/Art";
import { DISCLAIMER } from "@/app/constants";
import { PostCard, PostMeta } from "@/components/blog/PostCard";
import ShareBar from "@/components/blog/ShareBar";
import { ArrowLeft, ArrowRight } from "@/components/Icons";
import RichText from "@/components/RichText";
import { getPost, getPosts, imgUrl } from "@/lib/api";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  return p ? { title: p.title, description: p.excerpt, openGraph: { images: p.cover ? [imgUrl(p.cover)!] : undefined } } : { title: "Article not found" };
}

async function Article({ params }: { params: PageProps<"/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, all] = await Promise.all([getPost(slug), getPosts()]);
  if (!p) notFound();
  const idx = all.findIndex((x) => x.slug === slug);
  const more = all.filter((x) => x.slug !== slug).slice(0, 3);
  const next = all.length > 1 ? all[(idx + 1) % all.length] : null;
  return (
    <>
      <article>
        <div className="container-x max-w-3xl">
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center justify-between gap-4">
            <Link href="/blog" className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-green">
              <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" /> All articles
            </Link>
            <ol className="hidden items-center gap-2 text-xs text-muted sm:flex"><li><Link href="/" className="hover:text-green">Home</Link></li><li aria-hidden>/</li><li><Link href="/blog" className="hover:text-green">Journal</Link></li></ol>
          </nav>
          <PostMeta p={p} className="mb-4" />
          <h1 className="heading-xl mb-6 text-balance">{p.title}</h1>
          {p.excerpt && <p className="mb-8 font-serif text-xl font-light leading-snug text-muted md:text-2xl">{p.excerpt}</p>}
        </div>
        <div className="container-x max-w-5xl"><div className="aspect-[16/9] overflow-hidden rounded-2xl border border-line md:rounded-3xl"><Art tone="gold" src={imgUrl(p.cover)} alt={p.title} className="size-full" /></div></div>
        <div className="container-x max-w-2xl pt-10 md:pt-14">
          {/* Body is plain text from the admin editor: rendered as text, never as HTML */}
          <RichText text={p.body ?? ""} size="lg" />
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-y border-line py-5"><ShareBar title={p.title} /><Link href="/blog" className="btn-secondary !py-2.5">Back to journal</Link></div>
          <p className="mt-6 text-[11px] font-light leading-relaxed text-muted">{DISCLAIMER}</p>
        </div>
      </article>

      {next && next.slug !== slug && (
        <div className="container-x mt-14 max-w-2xl">
          <Link href={`/blog/${next.slug}`} className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 transition-colors duration-500 hover:border-gold">
            <span><span className="eyebrow mb-1">Up next</span><span className="font-serif text-xl text-green md:text-2xl">{next.title}</span></span>
            <ArrowRight size={22} className="shrink-0 text-green transition-transform duration-500 group-hover:translate-x-1.5" />
          </Link>
        </div>
      )}

      {more.length > 0 && (
        <section className="mt-16 border-t border-line bg-surface py-14 md:mt-24 md:py-20">
          <div className="container-x">
            <div className="mb-8 flex items-end justify-between gap-4"><h2 className="font-serif text-3xl md:text-4xl">Keep reading</h2><Link href="/blog" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-green underline underline-offset-4">View all</Link></div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{more.map((x, i) => <li key={x._id}><PostCard p={x} i={i} /></li>)}</ul>
          </div>
        </section>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/blog/[slug]">) {
  return <div className="pt-10 md:pt-14"><Suspense fallback={<div className="container-x h-96 animate-pulse rounded-2xl bg-surface" />}><Article params={props.params} /></Suspense></div>;
}
