import type { MetadataRoute } from "next";
import { getPosts, getProducts } from "@/lib/api";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, posts] = await Promise.all([getProducts("limit=60"), getPosts()]);
  const fixed = ["", "/products", "/about", "/blog", "/contact", "/diseases", "/consultation", "/dosha-quiz", "/privacy", "/terms", "/refund", "/cancellation", "/shipping"];
  return [
    ...fixed.map((p) => ({ url: `${SITE}${p}` })),
    ...products.items.map((p) => ({ url: `${SITE}/products/${p.slug}` })),
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}` })),
  ];
}
