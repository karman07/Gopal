"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { useMotion } from "@/lib/useMotion";

/** Staggered fade-up for direct children marked with [data-reveal]. */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useMotion(root, () => {
    const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    gsap.set(items, { opacity: 0, y: 36 });
    gsap.to(items, {
      opacity: 1,
      y: 0,
      duration: 1.1,
      ease: "power2.out",
      stagger: 0.12,
      scrollTrigger: { trigger: root.current, start: "top 80%", once: true },
    });
  });
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
