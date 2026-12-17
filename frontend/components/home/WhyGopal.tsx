import { DEFAULT_HOME } from "@/lib/home";
import type { WhyItem } from "@/lib/types";
import Reveal from "./Reveal";
import { SECTION_COPY } from "@/lib/copy";

export const ICONS = {
  leaf: "M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19c3-5 6-8 10-10",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
  shield: "M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01",
} as const;

export default function WhyGopal({ items = DEFAULT_HOME.why, eyebrow = SECTION_COPY.why.eyebrow, title = SECTION_COPY.why.title }: { items?: WhyItem[]; eyebrow?: string; title?: string }) {
  if (!items.length) return null;
  return (
    <section className="section-y bg-surface">
      <div className="container-x">
        <div className="mb-12 text-center md:mb-16">
          <span className="eyebrow mb-3">{eyebrow}</span>
          <h2 className="heading-xl">{title}</h2>
        </div>
        <Reveal className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
          {items.map((w, i) => (
            <div key={i} data-reveal className="text-center">
              <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="var(--c-gold)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-5" aria-hidden="true">
                <path d={ICONS[(w.icon ?? "leaf") in ICONS ? (w.icon as keyof typeof ICONS) : "leaf"]} />
              </svg>
              <h3 className="font-serif text-2xl">{w.title}</h3>
              <p className="mx-auto mt-2 max-w-[16rem] text-sm font-light text-muted">{w.text}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
