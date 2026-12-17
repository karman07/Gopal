import SmartImg from "@/components/ui/SmartImg";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BRAND_NAME, DISCLAIMER } from "@/app/constants";
import ProductBuy from "@/components/shop/ProductBuy";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductTabs from "@/components/shop/ProductTabs";
import ReviewForm from "@/components/shop/ReviewForm";
import { getProduct, getReviews, imgUrl } from "@/lib/api";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found" };
  const image = imgUrl(p.images?.[0]);
  return {
    title: p.name,
    description: p.shortDescription ?? p.description?.slice(0, 155),
    openGraph: { title: `${p.name} · ${BRAND_NAME}`, description: p.shortDescription, images: image ? [image] : undefined, type: "website" },
  };
}

async function Detail({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const [p, reviews] = await Promise.all([getProduct(slug), getReviews(slug)]);
  if (!p) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.shortDescription ?? p.description,
    image: p.images?.map(imgUrl),
    brand: { "@type": "Brand", name: BRAND_NAME },
    offers: p.packs.map((k) => ({ "@type": "Offer", priceCurrency: "INR", price: k.price, availability: k.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", name: k.label })),
    ...(p.ratingCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <ProductGallery images={p.images} name={p.name} slug={p.slug} />
        <div>
          {p.category && <span className="eyebrow mb-3">{p.category.name}</span>}
          <h1 className="heading-xl">{p.name}</h1>
          {p.shortDescription && <p className="mt-4 max-w-md text-sm font-light leading-relaxed text-muted">{p.shortDescription}</p>}
          {!!p.doshas?.length && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Suits</span>
              {p.doshas.map((d) => <span key={d} className="rounded-full border border-gold/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">{d}</span>)}
            </div>
          )}
          <div className="mt-8"><ProductBuy product={p} /></div>
          <div className="mt-10"><ProductTabs product={p} /></div>
          <p className="mt-8 border-t border-line pt-5 text-[11px] font-light leading-relaxed text-muted">{DISCLAIMER}</p>
        </div>
      </div>

      <section className="mt-20 grid gap-10 border-t border-line pt-14 md:grid-cols-2">
        <div>
          <span className="eyebrow mb-3">Reviews</span>
          <h2 className="heading-xl mb-6">What customers say</h2>
          {reviews.length === 0 ? <p className="text-sm text-muted">No reviews yet.</p> : (
            <ul className="space-y-6">
              {reviews.map((r, i) => (
                <li key={i}>
                  <div className="text-gold" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></div>
                  {r.text && <p className="mt-1 text-sm font-light">{r.text}</p>}
                  {!!r.images?.length && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {r.images.map((u) => <a key={u} href={imgUrl(u)} target="_blank" rel="noreferrer" aria-label="Open review photo"><SmartImg src={imgUrl(u)} alt="Customer photo" loading="lazy" className="size-20 rounded-lg border border-line object-cover" /></a>)}
                    </div>
                  )}
                  <p className="mt-1 text-[11px] uppercase tracking-[0.15em] text-muted">{r.name}{r.verified !== false && <span className="ml-2 text-green">✓ Verified buyer</span>}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="font-serif text-2xl">Write a review</h3>
          <div className="mt-4"><ReviewForm productId={p._id} slug={p.slug} /></div>
        </div>
      </section>
    </>
  );
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <section className="section-y">
      <div className="container-x">
        <Suspense fallback={<div className="h-[70vh] animate-pulse rounded-2xl bg-surface" />}>
          <Detail params={props.params} />
        </Suspense>
      </div>
    </section>
  );
}
