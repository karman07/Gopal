import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/shop/ProductCard";
import { getProducts } from "@/lib/api";
import Reveal from "./Reveal";
import { SECTION_COPY } from "@/lib/copy";

async function Grid() {
  let { items } = await getProducts("bestSeller=true&limit=8");
  if (!items.length) ({ items } = await getProducts("limit=8"));
  if (!items.length) return <p className="py-10 text-center text-muted">Products are on their way.</p>;
  return (
    <Reveal className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
      {items.slice(0, 8).map((p) => <div key={p._id} data-reveal><ProductCard product={p} /></div>)}
    </Reveal>
  );
}

export default function BestSellers({ eyebrow = SECTION_COPY.bestsellers.eyebrow, title = SECTION_COPY.bestsellers.title }: { eyebrow?: string; title?: string }) {
  return (
    <section className="section-y bg-cream">
      <div className="container-x">
        <div className="mb-10 text-center md:mb-14">
          <span className="eyebrow mb-3">{eyebrow}</span>
          <h2 className="heading-xl">{title}</h2>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><Grid /></Suspense>
        <div className="mt-12 text-center"><Link href="/products" className="btn-secondary">View all products</Link></div>
      </div>
    </section>
  );
}
