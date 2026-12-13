"use client";

import Link from "next/link";
import { useRef } from "react";
import Art from "@/components/Art";
import { gsap, headerH, stickyStage } from "@/lib/gsap";
import { DEFAULT_HOME } from "@/lib/home";
import { imgUrl, type Slide } from "@/lib/types";
import { useMotion } from "@/lib/useMotion";

const TONES = ["herb", "bottle", "gold", "farm", "deep"] as const;
const safeHref = (h?: string) => (h && /^(\/|https?:\/\/)/.test(h) ? h : "/products");

/**
 * Pinned full-screen stage with any number of slides (1 or more). While scrolling, the background
 * photo crossfades to the next slide and its headline, text and button take over.
 */
export default function HeroScroll({ slides = DEFAULT_HOME.slides }: { slides?: Slide[] }) {
  const root = useRef<HTMLDivElement>(null);
  const list = slides.length ? slides : DEFAULT_HOME.slides.slice(0, 1);
  const n = list.length;

  useMotion(root, ({ desktop }) => {
    if (n < 2) return;
    const len = () => window.innerHeight * (n - 1) * (desktop ? 0.95 : 0.8);
    const cleanup = stickyStage(root.current!, len);
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: root.current, start: () => `top ${headerH()}px`, end: () => `+=${len()}`, scrub: 0.6 },
    });
    tl.fromTo(".hero-img-0", { scale: 1 }, { scale: 1.08, duration: n - 1 }, 0).fromTo(".hero-hint", { opacity: 1 }, { opacity: 0, duration: 0.3 }, 0);
    for (let i = 1; i < n; i++) {
      const at = i - 0.55;
      tl.fromTo(`.hero-img-${i}`, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.7 }, at)
        .to(`.hero-slide-${i - 1}`, { opacity: 0, y: -28, duration: 0.35 }, at)
        .fromTo(`.hero-slide-${i}`, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.45 }, at + 0.35);
    }
    return cleanup;
  });

  return (
    <div ref={root} className="relative">
      <section className="sticky top-[var(--header-h)] relative h-[calc(100svh-var(--header-h))] min-h-[520px] overflow-hidden bg-green-deep text-cream" aria-roledescription="carousel" aria-label="Featured">
        {list.map((s, i) => (
          <Art key={i} tone={TONES[i % TONES.length]} src={imgUrl(s.image)} alt="" className={`hero-img-${i} absolute inset-0 size-full ${i === 0 ? "" : "opacity-0 motion-reduce:hidden"}`} />
        ))}
        <div className="absolute inset-0 bg-green-deep/45" />

        {list.map((s, i) => {
          const H = i === 0 ? "h1" : "h2";
          return (
            <div key={i} className={`hero-slide-${i} absolute inset-0 z-10 flex flex-col items-center justify-center px-5 pb-12 pt-10 text-center ${i === 0 ? "" : "opacity-0 motion-reduce:hidden"}`}>
              {s.eyebrow && <span className="eyebrow mb-5">{s.eyebrow}</span>}
              <H className="max-w-[18ch] text-balance break-words font-serif text-[clamp(2.4rem,9vw,7.5rem)] font-light leading-[0.95]">{s.title}</H>
              {(s.text || s.ctaLabel) && (
                <div className="mt-7 max-w-md">
                  {s.text && <p className="text-sm font-light leading-relaxed text-cream/85 md:text-base">{s.text}</p>}
                  {s.ctaLabel && <Link href={safeHref(s.ctaHref)} className="btn-primary mt-7 !border-cream/60 !bg-cream !text-green hover:!bg-gold hover:!text-white">{s.ctaLabel}</Link>}
                </div>
              )}
            </div>
          );
        })}

        {n > 1 && <span className="hero-hint absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-[0.35em] text-cream/70">Scroll</span>}
      </section>
    </div>
  );
}
