// Default section headings. Admin > Homepage > Section headings overrides these (settings.homepage.copy).
export type Copy = { eyebrow: string; title: string };
export const SECTION_COPY: Record<string, Copy> = {
  concerns: { eyebrow: "Shop by concern", title: "What would you like to support?" },
  bestsellers: { eyebrow: "Best sellers", title: "Loved by our community" },
  journey: { eyebrow: "The Journey", title: "From herb to bottle" },
  why: { eyebrow: "Why Gopal", title: "Care you can taste and trust" },
  story: { eyebrow: "Our story", title: "Ayurveda, the way it was meant to be made" },
  doshas: { eyebrow: "Know your prakriti", title: "Three doshas, one balance" },
  testimonials: { eyebrow: "Kind words", title: "From our customers" },
  journal: { eyebrow: "Journal", title: "Notes on Ayurveda" },
  newsletter: { eyebrow: "Stay in touch", title: "Quiet notes on Ayurveda" },
};
