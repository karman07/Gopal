"use client";

import { useRef } from "react";
import Art from "@/components/Art";
import { gsap, headerH, stickyStage } from "@/lib/gsap";
import { DEFAULT_HOME } from "@/lib/home";
import { imgUrl, type Step } from "@/lib/types";
import { useMotion } from "@/lib/useMotion";
import { SECTION_COPY } from "@/lib/copy";

/** Pinned 4-step herb-to-bottle journey: image swaps per step, progress line fills. */
const TONES = ["farm", "prepare", "bottle", "gold", "deep", "clean"] as const;
export default function Journey({ steps = DEFAULT_HOME.journey, eyebrow = SECTION_COPY.journey.eyebrow, title = SECTION_COPY.journey.title }: { steps?: Step[]; eyebrow?: string; title?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useMotion(root, ({ desktop }) => {
    const n = steps.length;
    if (n < 1) return;
    const len = () => window.innerHeight * n * (desktop ? 0.9 : 0.7);
    const cleanup = stickyStage(root.current!, len);
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: root.current,
        start: () => `top ${headerH()}px`,
        end: () => `+=${len()}`,
        scrub: 0.5,
      },
    });
    tl.fromTo(".j-line", { scaleY: 0 }, { scaleY: 1, duration: n }, 0);
    steps.forEach((_, i) => {
      if (i > 0) {
        tl.to(`.j-art-${i}`, { opacity: 1, duration: 0.4 }, i - 0.2);
        tl.to(`.j-art-${i - 1}`, { opacity: 0, duration: 0.4 }, i - 0.2);
      }
      tl.fromTo(`.j-step-${i}`, { opacity: 0.3 }, { opacity: 1, duration: 0.3 }, i === 0 ? 0 : i - 0.2);
      if (i < n - 1) tl.to(`.j-step-${i}`, { opacity: 0.3, duration: 0.3 }, i + 0.8);
    });
    return cleanup;
  });

  if (!steps.length) return null;
  return (
    <div ref={root} className="relative"><section className="sticky top-[var(--header-h)] relative min-h-[calc(100svh-var(--header-h))] bg-surface">
      <div className="container-x grid min-h-[calc(100svh-var(--header-h))] items-center gap-8 py-16 md:grid-cols-2 md:gap-16">
        <div className="relative order-2 md:order-1">
          <span className="eyebrow mb-4">{eyebrow}</span>
          <h2 className="heading-xl mb-10">{title}</h2>
          <div className="relative pl-8">
            <div className="absolute left-0 top-1 h-[calc(100%-0.5rem)] w-px bg-line" />
            <div className="j-line absolute left-0 top-1 h-[calc(100%-0.5rem)] w-px origin-top bg-gold" />
            <ol className="space-y-6 md:space-y-9">
              {steps.map((s, i) => (
                <li key={i} className={`j-step-${i}`}>
                  <span className="eyebrow mb-1">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="break-words font-serif text-2xl md:text-4xl">{s.title}</h3>
                  <p className="mt-1 max-w-sm text-sm font-light text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="relative order-1 aspect-[4/3] overflow-hidden rounded-2xl border border-line md:order-2 md:aspect-[4/5]">
          {steps.map((s, i) => (
            <Art
              key={i}
              tone={TONES[i % TONES.length]}
              src={imgUrl(s.image)}
              alt={s.title}
              className={`j-art-${i} absolute inset-0 size-full ${i === 0 ? "" : "opacity-0 motion-reduce:hidden"}`}
            />
          ))}
        </div>
      </div>
    </section></div>
  );
}
