import SmartImg from "@/components/ui/SmartImg";
import { Suspense } from "react";
import { API_BASE_URL } from "@/app/constants";
import { imgUrl } from "@/lib/types";
import { SECTION_COPY } from "@/lib/copy";

interface R { _id: string; name: string; avatar?: string; user?: { avatar?: string }; rating: number; text: string; product?: { name: string } }

async function List({ eyebrow, title }: { eyebrow: string; title: string }) {
  let reviews: R[] = [];
  try {
    const r = await fetch(`${API_BASE_URL}/reviews/featured`, { next: { revalidate: 300 } });
    if (r.ok) reviews = await r.json();
  } catch { /* backend unreachable: hide section */ }
  if (!reviews.length) return null; // only real, approved reviews are shown
  return (
    <section className="section-y bg-surface">
      <div className="container-x">
        <div className="mb-10 text-center md:mb-14"><span className="eyebrow mb-3">{eyebrow}</span><h2 className="heading-xl">{title}</h2></div>
        <ul className="grid gap-6 md:grid-cols-3">
          {reviews.slice(0, 6).map((r) => (
            <li key={r._id} className="card p-7">
              <div className="text-gold" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}</div>
              <p className="mt-3 font-serif text-xl font-light leading-snug">“{r.text}”</p>
              <div className="mt-5 flex items-center gap-3">
                {imgUrl(r.avatar || r.user?.avatar)
                  ? /* eslint-disable-next-line @next/next/no-img-element */ <SmartImg src={imgUrl(r.avatar || r.user?.avatar)} alt="" loading="lazy" className="size-11 shrink-0 rounded-full border border-line object-cover" />
                  : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-green font-serif text-lg text-cream">{r.name?.[0]?.toUpperCase()}</span>}
                <p className="min-w-0 text-[11px] uppercase tracking-[0.18em] text-muted"><b className="block truncate font-semibold text-green">{r.name}</b>{r.product ? <span className="block truncate">{r.product.name}</span> : null}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Testimonials({ eyebrow = SECTION_COPY.testimonials.eyebrow, title = SECTION_COPY.testimonials.title }: { eyebrow?: string; title?: string }) {
  return <Suspense fallback={null}><List eyebrow={eyebrow} title={title} /></Suspense>;
}
