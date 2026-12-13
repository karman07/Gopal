import { Suspense } from "react";
import HeroScroll from "./HeroScroll";
import Journey from "./Journey";
import type { ReactNode } from "react";
import TrustNumbers from "./TrustNumbers";
import { DEFAULT_HOME, resolveHome, type HomeContent } from "@/lib/home";
import ConcernRail from "./ConcernRail";
import { getConcerns, getPublicSettings } from "@/lib/api";
import { CONCERNS } from "@/lib/content";
import { SECTION_COPY } from "@/lib/copy";

type Copy = { eyebrow: string; title: string };
type Render = (c: Copy, home: HomeContent) => ReactNode;
// Renders a section with its (admin-editable) heading and content; falls back to defaults while loading or if unset.
async function CopyData({ id, render }: { id: string; render: Render }) {
  const s = await getPublicSettings();
  const o = s?.homepage?.copy?.[id] ?? {};
  const d = SECTION_COPY[id];
  return <>{render({ eyebrow: o.eyebrow?.trim() || d.eyebrow, title: o.title?.trim() || d.title }, resolveHome(s?.homepage))}</>;
}
export const CopySection = ({ id, render }: { id: string; render: Render }) => (
  <Suspense fallback={render(SECTION_COPY[id], DEFAULT_HOME)}><CopyData id={id} render={render} /></Suspense>
);

async function HeroData() {
  const s = await getPublicSettings();
  return <HeroScroll slides={resolveHome(s?.homepage).slides} />;
}
async function JourneyData() {
  const s = await getPublicSettings();
  const o = s?.homepage?.copy?.journey ?? {};
  return <Journey steps={resolveHome(s?.homepage).journey} eyebrow={o.eyebrow?.trim() || SECTION_COPY.journey.eyebrow} title={o.title?.trim() || SECTION_COPY.journey.title} />;
}
async function StatsData() {
  const s = await getPublicSettings();
  return <TrustNumbers stats={resolveHome(s?.homepage).stats} />;
}

export const HeroSection = () => <Suspense fallback={<HeroScroll />}><HeroData /></Suspense>;
export const JourneySection = () => <Suspense fallback={<Journey />}><JourneyData /></Suspense>;
export const StatsSection = () => <Suspense fallback={<TrustNumbers />}><StatsData /></Suspense>;

// Admin > Concerns controls name, line, image and order; the static list is the fallback.
const TONES = ["farm", "gold", "deep", "prepare", "bottle", "clean"] as const;
export async function ConcernsData({ eyebrow, title }: { eyebrow: string; title: string }) {
  const list = await getConcerns();
  const items = list.length
    ? list.map((c, i) => ({ slug: c.slug, name: c.name, line: c.description ?? "", image: c.image, tone: TONES[i % TONES.length] }))
    : CONCERNS;
  return <ConcernRail eyebrow={eyebrow} title={title} items={items} />;
}
