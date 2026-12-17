"use client";

import Link from "next/link";
import { useRef } from "react";
import Art from "@/components/Art";
import { CONCERNS } from "@/lib/content";
import { imgUrl } from "@/lib/types";
import { gsap, headerH, stickyStage } from "@/lib/gsap";
import { useMotion } from "@/lib/useMotion";
import { SECTION_COPY } from "@/lib/copy";

/** Horizontal card rail driven by vertical scroll, with light parallax on each image. */
export default function ConcernRail({ eyebrow = SECTION_COPY.concerns.eyebrow, title = SECTION_COPY.concerns.title, items = CONCERNS }: { eyebrow?: string; title?: string; items?: typeof CONCERNS }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useMotion(root, ({ desktop }) => {
    const el = track.current!;
    const dist = () => Math.max(0, el.scrollWidth - window.innerWidth + (desktop ? 96 : 40));
    const cleanup = stickyStage(root.current!, dist);
    const tween = gsap.to(el, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: root.current,
        start: () => `top ${headerH()}px`,
        end: () => `+=${dist()}`,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });
    if (desktop) {
      gsap.utils.toArray<HTMLElement>(".rail-img").forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -6 },
          {
            xPercent: 6,
            ease: "none",
            scrollTrigger: { trigger: img, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          },
        );
      });
    }
    // rail becomes pinned: stop native horizontal scroll
    root.current!.querySelector<HTMLElement>(".rail-scroll")!.style.overflowX = "visible";
    return cleanup;
  });

  return (
    <div ref={root} className="relative"><section className="sticky top-[var(--header-h)] relative flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center overflow-hidden bg-cream py-10">
      <div className="container-x mb-8 md:mb-12">
        <span className="eyebrow mb-3">{eyebrow}</span>
        <h2 className="heading-xl">{title}</h2>
      </div>
      <div className="rail-scroll overflow-x-auto px-5 md:px-12">
        <div ref={track} className="flex w-max gap-4 md:gap-6">
          {items.map((c) => (
            <Link
              key={c.slug}
              href={`/products?concern=${c.slug}`}
              className="group relative block h-[52svh] w-[72vw] shrink-0 overflow-hidden rounded-2xl border border-line md:h-[56svh] md:w-[26vw]"
            >
              <Art tone={c.tone} src={imgUrl(c.image)} alt={c.name} className="rail-img absolute -inset-[8%] h-[116%] w-[116%] max-w-none transition-transform duration-[2000ms] group-hover:scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-t from-green-deep/70 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-cream">
                <h3 className="font-serif text-3xl font-light">{c.name}</h3>
                <p className="mt-1 text-xs font-light text-cream/80">{c.line}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section></div>
  );
}
