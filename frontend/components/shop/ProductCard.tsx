import Link from "next/link";
import { ViewTransition } from "react";
import ProductImage from "./ProductImage";
import { rupees, type Product } from "@/lib/types";
import AddToCart from "./AddToCart";
import WishlistButton from "./WishlistButton";

export default function ProductCard({ product }: { product: Product }) {
  const pack = product.packs.find((p) => p.stock > 0) ?? product.packs[0];
  return (
    <article className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-surface">
        <Link href={`/products/${product.slug}`} className="block size-full" aria-label={product.name}>
          <ViewTransition name={`product-${product.slug}`} share="morph" default="none">
            <ProductImage fit="cover" src={product.images?.[0]} alt={product.name} className="size-full transition-transform duration-[2000ms] group-hover:scale-[1.04]" />
          </ViewTransition>
        </Link>
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-green px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold">
            {product.badge}
          </span>
        )}
        <WishlistButton productId={product._id} className="absolute right-3 top-3" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center gap-2 bg-gradient-to-t from-green-deep/60 to-transparent p-4 pt-16 opacity-0 transition-opacity duration-500 group-hover:opacity-100 max-md:hidden">
          <Link href={`/products/${product.slug}`} className="btn-secondary pointer-events-auto !px-5 !py-2.5 !text-[10px]">Explore</Link>
          <span className="pointer-events-auto"><AddToCart product={product} pack={pack} compact /></span>
        </div>
      </div>
      <div className="mt-4 space-y-1 text-center">
        {product.category && <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-muted">{product.category.name}</span>}
        <h3 className="font-serif text-xl">{product.name}</h3>
        <p className="text-sm font-medium">
          {product.packs.length > 1 && <span className="text-xs font-light text-muted">From </span>}
          {rupees(product.minPrice)}
        </p>
        <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">Inc. all taxes</span>
      </div>
      <div className="mt-3 flex justify-center md:hidden"><AddToCart product={product} pack={pack} compact /></div>
    </article>
  );
}
