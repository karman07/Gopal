import type { Metadata } from "next";
import { Suspense } from "react";
import { FeaturedPost, PostCard } from "@/components/blog/PostCard";
import { getPosts } from "@/lib/api";

export const metadata: Metadata = { title: "Journal", description: "Notes on Ayurveda: routines, seasonal eating and simple home practices." };
export const instant = false;

async function List() {
  const posts = await getPosts();
  if (!posts.length) return <p className="py-16 text-center text-muted">Articles are coming soon.</p>;
  const [first, ...rest] = posts;
  return (
    <div className="space-y-10 md:space-y-14">
      <FeaturedPost p={first} />
      {rest.length > 0 && (
        <>
          <div className="flex items-center gap-4"><h2 className="font-serif text-2xl md:text-3xl">More to read</h2><span className="h-px flex-1 bg-line" /></div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{rest.map((p, i) => <li key={p._id}><PostCard p={p} i={i + 1} /></li>)}</ul>
        </>
      )}
    </div>
  );
}

export default function BlogPage() {
  return (
    <section className="section-y"><div className="container-x">
      <div className="mb-10 text-center md:mb-14"><span className="eyebrow mb-3">The journal</span><h1 className="heading-xl">Notes on Ayurveda</h1><p className="mx-auto mt-4 max-w-lg text-sm font-light text-muted md:text-base">Unhurried reading on daily routines, seasonal eating and simple home practices.</p></div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}><List /></Suspense>
    </div></section>
  );
}
