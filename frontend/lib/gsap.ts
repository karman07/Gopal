"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export { gsap, ScrollTrigger };

/** Sticky navbar height in px (CSS var --header-h), so pinned sections sit directly below it. */
export const headerH = () => (typeof window === "undefined" ? 80 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 80);

/**
 * Scroll-driven "stage" without ScrollTrigger pin (pin re-parents the node into a pin-spacer, which
 * breaks React when Next's Activity hides/shows pages). The wrapper is made `stage + length` tall and
 * the stage is `position: sticky`. Returns a cleanup.
 */
export function stickyStage(wrap: HTMLElement, length: () => number) {
  const stage = wrap.firstElementChild as HTMLElement;
  const set = () => { wrap.style.height = `${stage.offsetHeight + length()}px`; };
  set();
  ScrollTrigger.addEventListener("refreshInit", set);
  return () => { ScrollTrigger.removeEventListener("refreshInit", set); wrap.style.height = ""; };
}
