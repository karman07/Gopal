import Link from "next/link";
import { Suspense } from "react";
import { FeaturedPost, PostCard } from "@/components/blog/PostCard";
import { ArrowRight } from "@/components/Icons";
import { getPosts, getPublicSettings } from "@/lib/api";
import { SECTION_COPY } from "@/lib/copy";

async function List() {
  const posts = (await getPosts()).slice(0, 3);
  if (!posts.length) return null;
  const c = { ...SECTION_COPY.journal, ...((await getPublicSettings())?.homepage?.copy?.journal ?? {}) };
  const [first, ...rest] = posts;
  return (
    <section className="section-y bg-cream">
      <div className="container-x">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
          <div><span className="eyebrow mb-3">{c.eyebrow}</span><h2 className="heading-xl">{c.title}</h2></div>
          <Link href="/blog" className="group inline-flex items-center gap-2 rounded-full border border-green px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-green transition-colors duration-500 hover:bg-green hover:text-cream">
            All articles <ArrowRight size={16} className="transition-transform duration-500 group-hover:translate-x-1" />
          </Link>
        </div>
        <FeaturedPost p={first} />
        {rest.length > 0 && <ul className="mt-6 grid gap-6 sm:grid-cols-2">{rest.map((p, i) => <li key={p._id}><PostCard p={p} i={i + 1} /></li>)}</ul>}
      </div>
    </section>
  );
}

export default function BlogStrip() { return <Suspense fallback={null}><List /></Suspense>; }
