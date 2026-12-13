import { DOSHAS, JOURNEY, STATS, WHY } from "@/lib/content";
import type { DoshaItem, PublicSettings, Slide, StatItem, Step, Story, WhyItem } from "@/lib/types";

const g = (n: string) => `/generated/${n}.webp`;

export interface HomeContent { slides: Slide[]; journey: Step[]; why: WhyItem[]; doshas: DoshaItem[]; stats: StatItem[]; story: Story }

/** Defaults used until the shop owner edits them in Admin > Homepage content. */
export const DEFAULT_HOME: HomeContent = {
  slides: [
    { image: g("hero-1"), eyebrow: "Gopal Ayurvedic Center", title: "Rooted in nature", text: "Herbs sourced from growers who follow traditional, seasonal harvesting.", ctaLabel: "Our story", ctaHref: "/about" },
    { image: g("hero-2"), eyebrow: "Classical formulations", title: "Prepared with patience", text: "Ground, steeped and prepared by classical methods, in small batches.", ctaLabel: "Shop the collection", ctaHref: "/products" },
    { image: g("hero-3"), eyebrow: "Made for daily rituals", title: "Delivered with care", text: "Glass bottles, protective packaging and tracked delivery across India.", ctaLabel: "Explore oils", ctaHref: "/products?category=oils" },
  ],
  journey: JOURNEY.map((s, i) => ({ title: s.title, text: s.text, image: g(`journey-${i + 1}`) })),
  why: WHY.map((w) => ({ title: w.title, text: w.text, icon: w.icon })),
  doshas: DOSHAS.map((d) => ({ name: d.name, element: d.element, text: d.text, image: g(`dosha-${d.name.toLowerCase()}`) })),
  stats: STATS,
  story: { image: g("story-1"), text: "Gopal Ayurvedic Center prepares classical Ayurvedic products with patience: sourced thoughtfully, made in small batches and packed with care. No shortcuts, no noise.", buttonLabel: "Read our story", buttonHref: "/about" },
};

/** Settings win when present (even an empty list, which hides that section); slides always keep at least the default hero. */
export function resolveHome(h?: PublicSettings["homepage"] | null): HomeContent {
  const pick = <T,>(v: T[] | undefined, d: T[]) => (Array.isArray(v) ? v : d);
  const slides = pick(h?.slides, DEFAULT_HOME.slides);
  return {
    slides: slides.length ? slides : DEFAULT_HOME.slides.slice(0, 1),
    journey: pick(h?.journey, DEFAULT_HOME.journey),
    why: pick(h?.why, DEFAULT_HOME.why),
    doshas: pick(h?.doshas, DEFAULT_HOME.doshas),
    stats: pick(h?.stats, DEFAULT_HOME.stats),
    story: { ...DEFAULT_HOME.story, ...(h?.story ?? {}) },
  };
}
