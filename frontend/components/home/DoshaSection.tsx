"use client";

import DoshaQuizDialog from "./DoshaQuizDialog";
import { useRef, useState } from "react";
import Art from "@/components/Art";
import { DEFAULT_HOME } from "@/lib/home";
import { imgUrl, type DoshaItem } from "@/lib/types";
import { ScrollTrigger, headerH, stickyStage } from "@/lib/gsap";
import { useMotion } from "@/lib/useMotion";
import { SECTION_COPY } from "@/lib/copy";

/** Vata / Pitta / Kapha panels expand one by one as you scroll through the pinned section. */
const TONES = ["herb", "gold", "deep", "farm", "bottle"] as const;
export default function DoshaSection({ items = DEFAULT_HOME.doshas, eyebrow = SECTION_COPY.doshas.eyebrow, title = SECTION_COPY.doshas.title }: { items?: DoshaItem[]; eyebrow?: string; title?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [scrolly, setScrolly] = useState(false);

  useMotion(root, ({ desktop }) => {
    if (items.length < 2) return;
    setScrolly(true);
    const len = () => window.innerHeight * items.length * (desktop ? 0.7 : 0.55);
    const stop = stickyStage(root.current!, len);
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: () => `top ${headerH()}px`,
      end: () => `+=${len()}`,
      onUpdate: (self) => setActive(Math.min(items.length - 1, Math.floor(self.progress * items.length))),
    });
    return () => {
      st.kill();
      stop();
      setScrolly(false);
    };
  });

  if (!items.length) return null;
  return (
    <div ref={root} className="relative"><section className="sticky top-[var(--header-h)] flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center bg-surface py-12">
      <div className="container-x w-full">
        <div className="mb-8 md:mb-12">
          <span className="eyebrow mb-3">{eyebrow}</span>
          <h2 className="heading-xl">{title}</h2>
        </div>
        <div className="flex h-[58svh] flex-col gap-3 md:flex-row">
          {items.map((d, i) => {
            const open = !scrolly || i === active;
            return (
              <article
                key={i}
                className={`relative min-h-0 overflow-hidden rounded-2xl border border-line transition-[flex-grow] duration-[900ms] ease-out ${
                  open ? "grow-[4]" : "grow-[1]"
                } basis-0`}
              >
                <Art tone={TONES[i % TONES.length]} src={imgUrl(d.image)} alt={d.name} className="absolute inset-0 size-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-green-deep/75 via-green-deep/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-cream md:p-8">
                  <span className="eyebrow mb-1">{d.element}</span>
                  <h3 className="font-serif text-3xl font-light md:text-5xl">{d.name}</h3>
                  <p className={`mt-2 max-w-sm text-sm font-light transition-opacity duration-700 ${open ? "opacity-100" : "opacity-0"}`}>
                    {d.text}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
        <DoshaQuizDialog className="btn-secondary mt-8" />
      </div>
    </section></div>
  );
}
