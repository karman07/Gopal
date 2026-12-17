import SmartImg from "@/components/ui/SmartImg";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FilterBar from "@/components/shop/FilterBar";
import ProductCard from "@/components/shop/ProductCard";
import { imgUrl } from "@/lib/types";
import { getCategories, getConcerns, getProducts } from "@/lib/api";

// Providers (a Client Component) wraps every page, so Next's dev-only instant-navigation check cannot render it.
export const instant = false;

export const metadata: Metadata = { title: "Shop", description: "Ayurvedic churnas, oils, tablets and herbs from Gopal Ayurvedic Center." };

const KEYS = ["category", "concern", "dosha", "minPrice", "maxPrice", "inStock", "q", "sort", "page"] as const;

async function Results({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of KEYS) { const v = sp[k]; if (typeof v === "string" && v) qs.set(k, v); }
  const page = Number(qs.get("page") ?? 1);
  const [cats, cons, data] = await Promise.all([getCategories(), getConcerns(), getProducts(qs.toString())]);
  const pageHref = (p: number) => { const n = new URLSearchParams(qs); n.set("page", String(p)); return `/products?${n.toString()}`; };
  return (
    <>
      {cons.length > 0 && (
        <nav aria-label="Shop by concern" className="-mx-5 mb-8 flex gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:justify-center md:px-0">
          {cons.map((c) => {
            const on = qs.get("concern")?.split(",").includes(c.slug);
            return (
              <Link key={c.slug} href={on ? "/products" : `/products?concern=${c.slug}`} className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center md:w-24">
                <span className={`size-16 overflow-hidden rounded-full border-2 bg-surface md:size-20 ${on ? "border-gold" : "border-line group-hover:border-gold"}`}>
                  {c.image && <SmartImg src={imgUrl(c.image)} alt="" loading="lazy" className="size-full object-cover" />}
                </span>
                <span className={`text-xs ${on ? "font-semibold text-green" : "text-muted"}`}>{c.name}</span>
              </Link>
            );
          })}
        </nav>
      )}
      <Suspense fallback={null}><FilterBar categories={cats} concerns={cons} total={data.total} /></Suspense>
      {data.items.length === 0 ? (
        <div className="py-20 text-center"><p className="font-serif text-2xl">Nothing matches yet</p><p className="mt-2 text-sm text-muted">Try fewer filters or a different word.</p><Link href="/products" className="btn-secondary mt-6">Clear all filters</Link></div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
      {data.pages > 1 && (
        <nav className="mt-14 flex items-center justify-center gap-4" aria-label="Pagination">
          {page > 1 && <Link data-scroll-top className="btn-secondary" href={pageHref(page - 1)}>Previous</Link>}
          <span className="text-xs text-muted">Page {page} of {data.pages}</span>
          {page < data.pages && <Link data-scroll-top className="btn-secondary" href={pageHref(page + 1)}>Next</Link>}
        </nav>
      )}
    </>
  );
}

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <section className="section-y">
      <div className="container-x">
        <div className="mb-10 text-center md:mb-14">
          <span className="eyebrow mb-3">The collection</span>
          <h1 className="heading-xl">Shop Ayurveda</h1>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
