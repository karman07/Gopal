import type { Tone } from "@/components/Art";

// Editorial copy for the home page. Later served from the admin "Homepage" module.
// Compliance: "traditionally used to support...", never cure/treat claims.

export const CONCERNS: { slug: string; name: string; line: string; tone: Tone; image?: string }[] = [
  { slug: "digestion", image: "/generated/concern-digestion.webp", name: "Digestion", line: "Traditionally used to support healthy digestion.", tone: "farm" },
  { slug: "immunity", image: "/generated/concern-immunity.webp", name: "Immunity", line: "Everyday herbs for seasonal wellbeing.", tone: "gold" },
  { slug: "stress-sleep", image: "/generated/concern-sleep.webp", name: "Stress & Sleep", line: "Calming botanicals for restful evenings.", tone: "deep" },
  { slug: "skin-hair", image: "/generated/concern-skin-hair.webp", name: "Skin & Hair", line: "Classic oils and powders for daily care.", tone: "prepare" },
  { slug: "joints", image: "/generated/concern-joints.webp", name: "Joints & Mobility", line: "Warming oils, traditionally used for comfort.", tone: "bottle" },
  { slug: "womens-wellness", image: "/generated/concern-womens.webp", name: "Women's Wellness", line: "Gentle support through every season.", tone: "clean" },
];

export const JOURNEY: { title: string; text: string; tone: Tone }[] = [
  { title: "Farm", text: "Herbs are sourced from growers who follow traditional, seasonal harvesting.", tone: "farm" },
  { title: "Clean", text: "Each batch is sorted, washed and dried by hand, away from harsh processing.", tone: "clean" },
  { title: "Prepare", text: "Ground, steeped and prepared by classical methods, in small batches.", tone: "prepare" },
  { title: "Pack", text: "Sealed in glass and tin to protect freshness until it reaches you.", tone: "pack" },
];

export const WHY: { title: string; text: string; icon: "leaf" | "flask" | "shield" | "truck" }[] = [
  { title: "Classical formulations", text: "Rooted in texts practitioners have relied on for generations.", icon: "leaf" },
  { title: "Small-batch preparation", text: "Made in limited runs so every jar stays fresh.", icon: "flask" },
  { title: "Quality checked", text: "Every batch is checked before it is packed and shipped.", icon: "shield" },
  { title: "Delivered with care", text: "Protective packaging and tracked delivery across India.", icon: "truck" },
];

export const DOSHAS: { name: string; element: string; text: string; tone: Tone; image?: string }[] = [
  { name: "Vata", image: "/generated/dosha-vata.webp", element: "Air & Space", text: "Light, dry and quick. Traditionally balanced with warmth, oil and routine.", tone: "clean" },
  { name: "Pitta", image: "/generated/dosha-pitta.webp", element: "Fire & Water", text: "Sharp, warm and focused. Traditionally balanced with cooling, soothing foods.", tone: "gold" },
  { name: "Kapha", image: "/generated/dosha-kapha.webp", element: "Earth & Water", text: "Steady, heavy and calm. Traditionally balanced with lightness and movement.", tone: "farm" },
];

export const STATS: { value: number; suffix: string; label: string }[] = [
  { value: 3, suffix: "", label: "Doshas guide our range" },
  { value: 6, suffix: "", label: "Wellness concerns covered" },
  { value: 4, suffix: "", label: "Steps from farm to bottle" },
  { value: 100, suffix: "%", label: "Plant-based ingredients" },
];

export const CATEGORY_STRIP: { slug: string; name: string; tone: Tone; image?: string }[] = [
  { slug: "churna", image: "/generated/cat-churna.webp", name: "Churna", tone: "gold" },
  { slug: "oils", image: "/generated/cat-oils.webp", name: "Oils", tone: "bottle" },
  { slug: "tablets", image: "/generated/cat-tablets.webp", name: "Tablets", tone: "farm" },
  { slug: "syrups", image: "/generated/cat-syrups.webp", name: "Syrups", tone: "prepare" },
  { slug: "herbs", image: "/generated/cat-herbs.webp", name: "Raw Herbs", tone: "herb" },
  { slug: "care", image: "/generated/cat-care.webp", name: "Daily Care", tone: "clean" },
];
