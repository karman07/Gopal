import Link from "next/link";
import { Suspense } from "react";
import Art, { type Tone } from "@/components/Art";
import { getCategories } from "@/lib/api";
import { CATEGORY_STRIP } from "@/lib/content";
import { imgUrl, type Taxo } from "@/lib/types";

type Item = { slug: string; name: string; tone: Tone; image?: string };
const TONES: Tone[] = ["gold", "bottle", "farm", "prepare", "herb", "clean"];

/** Round category strip: edge-to-edge scroller with inner padding so nothing clips on mobile. */
function View({ items }: { items: Item[] }) {
  return (
    <section className="border-b border-line bg-cream py-8 md:py-12">
      <div className="-mx-0 overflow-x-auto [scrollbar-width:none]">
        <ul className="flex w-max gap-5 px-5 md:mx-auto md:gap-10 md:px-12">
          {items.map((c) => (
            <li key={c.slug}>
              <Link href={`/products?category=${c.slug}`} className="group flex w-20 flex-col items-center gap-3 md:w-28">
                <span className="block size-20 overflow-hidden rounded-full border border-line transition-colors duration-500 group-hover:border-gold md:size-28">
                  <Art tone={c.tone} src={imgUrl(c.image)} alt={c.name} className="size-full transition-transform duration-[1500ms] group-hover:scale-[1.06]" />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.25em]">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Admin > Categories controls name, image, order and "show in strip". Static list is the fallback.
async function Data() {
  const cats = (await getCategories()) as (Taxo & { showInStrip?: boolean })[];
  const items = cats.filter((c) => c.showInStrip !== false).map((c, i) => ({ slug: c.slug, name: c.name, image: c.image, tone: TONES[i % TONES.length] }));
  return <View items={items.length ? items : CATEGORY_STRIP} />;
}

export default function CategoryStrip() {
  return <Suspense fallback={<View items={CATEGORY_STRIP} />}><Data /></Suspense>;
}
