"use client";

import { useEffect, type RefObject } from "react";
import { gsap } from "@/lib/gsap";

export type MotionConditions = { motion: boolean; desktop: boolean };

/**
 * Runs `build` inside a scoped gsap.matchMedia context, only when the user has not
 * asked for reduced motion. Everything is reverted on unmount / media change.
 */
export function useMotion(
  scope: RefObject<HTMLElement | null>,
  build: (c: MotionConditions) => void | (() => void),
) {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 768px)" },
      (ctx) => {
        const c = ctx.conditions as MotionConditions;
        if (!c.motion) return;
        return build(c);
      },
      scope.current ?? undefined,
    );
    return () => mm.revert();
    // build is intentionally created once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
