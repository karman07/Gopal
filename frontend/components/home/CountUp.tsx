"use client";

import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useMotion } from "@/lib/useMotion";

export default function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useMotion(el, () => {
    const obj = { v: 0 };
    const node = el.current;
    if (!node) return;
    node.textContent = `0${suffix}`;
    gsap.to(obj, {
      v: to,
      duration: 2,
      ease: "power2.out",
      onUpdate: () => {
        node.textContent = `${Math.round(obj.v)}${suffix}`;
      },
      scrollTrigger: { trigger: el.current, start: "top 90%", once: true },
    });
  });
  return (
    <span ref={el}>
      {to}
      {suffix}
    </span>
  );
}
