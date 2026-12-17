import SmartImg from "@/components/ui/SmartImg";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductCard from "@/components/shop/ProductCard";
import { getDisease, getProducts } from "@/lib/api";
import { imgUrl } from "@/lib/types";
import { DISCLAIMER } from "@/app/constants";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/diseases/[slug]">): Promise<Metadata> {
  const d = await getDisease((await params).slug);
  return d ? { title: `${d.name}: Ayurvedic care`, description: d.summary } : {};
}

async function Detail({ params }: { params: PageProps<"/diseases/[slug]">["params"] }) {
  const d = await getDisease((await params).slug);
  if (!d) notFound();
  const products = d.concern ? (await getProducts(`concern=${d.concern.slug}&limit=4`)).items : [];
  return (
    <>
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <Link href="/diseases" className="text-[11px] uppercase tracking-[0.2em] text-gold">← Diseases A–Z</Link>
          <h1 className="heading-xl mt-3">{d.name}</h1>
          {d.concern && <p className="mt-2 text-xs uppercase tracking-[0.18em] text-muted">{d.concern.name}</p>}
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-muted">{d.description || d.summary}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/consultation?concern=${encodeURIComponent(d.name)}`} className="btn-primary">Consult our vaidya</Link>
            {d.concern && <Link href={`/products?concern=${d.concern.slug}`} className="btn-secondary">Shop {d.concern.name}</Link>}
          </div>
        </div>
        {d.image && <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-surface"><SmartImg src={imgUrl(d.image)} alt={d.name} className="size-full object-cover" /></div>}
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {!!d.symptoms?.length && <div className="card p-6"><h2 className="font-serif text-2xl">Common signs</h2><ul className="mt-3 space-y-2 text-sm">{d.symptoms.map((s) => <li key={s} className="flex gap-2"><span className="text-gold">•</span>{s}</li>)}</ul></div>}
        {!!d.tips?.length && <div className="card p-6"><h2 className="font-serif text-2xl">Self-care tips</h2><ul className="mt-3 space-y-2 text-sm">{d.tips.map((s) => <li key={s} className="flex gap-2"><span className="text-gold">✓</span>{s}</li>)}</ul></div>}
      </div>

      {products.length > 0 && (
        <div className="mt-14">
          <h2 className="mb-6 font-serif text-3xl">Products for {d.concern?.name}</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </div>
      )}
      <p className="mt-12 text-center text-xs text-muted">{DISCLAIMER}</p>
    </>
  );
}

export default function DiseasePage(props: PageProps<"/diseases/[slug]">) {
  return (
    <section className="section-y"><div className="container-x"><Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><Detail params={props.params} /></Suspense></div></section>
  );
}
