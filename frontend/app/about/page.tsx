import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Art from "@/components/Art";
import Reveal from "@/components/home/Reveal";
import { getPublicSettings } from "@/lib/api";
import { imgUrl, type About, type AboutSection } from "@/lib/types";
import { ICONS } from "@/components/home/WhyGopal";

export const metadata: Metadata = { title: "Our story", description: "How Gopal Ayurvedic Center sources, prepares and packs its Ayurvedic products." };
export const instant = false;

const DEFAULT: About = {
  eyebrow: "Our story", title: "Ayurveda, made the slow way",
  text: "We prepare classical Ayurvedic products with patience: herbs sourced thoughtfully, made in small batches and packed with care.",
  heroImage: "/generated/about-hero.webp",
  sections: [{ layout: "image-right", title: "Rooted in tradition", text: "Ayurveda looks at the whole person: the body, the season and the daily routine. Our range follows that thinking, with simple formulations and honest ingredient lists.\n\nEvery statement on this site uses the language of tradition. We do not claim to diagnose, treat or cure any disease.", image: "/generated/about-1.webp", buttonLabel: "Explore the range", buttonHref: "/products" }],
  values: [], team: [],
};
const safe = (h?: string) => (h && /^(\/|https?:\/\/)/.test(h) ? h : "/products");
const TONES = ["farm", "prepare", "bottle", "gold"] as const;

function Paras({ text, className = "" }: { text?: string; className?: string }) {
  return <div className={`space-y-4 text-sm font-light leading-relaxed text-muted md:text-base ${className}`}>{(text ?? "").split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>;
}

function Section({ s, i }: { s: AboutSection; i: number }) {
  const layout = s.layout ?? "image-right";
  const head = (<>{s.eyebrow && <span className="eyebrow mb-3">{s.eyebrow}</span>}{s.title && <h2 className="heading-xl mb-5 !text-[clamp(1.9rem,4.5vw,3.25rem)]">{s.title}</h2>}</>);
  const btn = s.buttonLabel && <Link href={safe(s.buttonHref)} className="btn-primary mt-7">{s.buttonLabel}</Link>;
  if (layout === "text" || (layout !== "full" && !s.image)) {
    return <section className="py-12 md:py-16"><Reveal className="container-x max-w-3xl"><div data-reveal>{head}<Paras text={s.text} />{btn}</div></Reveal></section>;
  }
  if (layout === "full") {
    return (
      <section className="py-12 md:py-16"><div className="container-x">
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-line md:aspect-[21/9]"><Art tone={TONES[i % 4]} src={imgUrl(s.image)} alt={s.title ?? ""} className="size-full" /></div>
        <div className="mx-auto mt-8 max-w-3xl text-center">{head}<Paras text={s.text} />{btn}</div>
      </div></section>
    );
  }
  const flip = layout === "image-left";
  return (
    <section className="py-12 md:py-16"><Reveal className="container-x grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div data-reveal className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-line ${flip ? "" : "md:order-2"}`}><Art tone={TONES[i % 4]} src={imgUrl(s.image)} alt={s.title ?? ""} className="size-full transition-transform duration-[2000ms] hover:scale-[1.03]" /></div>
      <div data-reveal>{head}<Paras text={s.text} />{btn}</div>
    </Reveal></section>
  );
}

async function Content() {
  const a: About = { ...DEFAULT, ...((await getPublicSettings())?.about ?? {}) };
  const sections = a.sections ?? DEFAULT.sections ?? [];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-green-deep text-cream">
        <Art tone="farm" src={imgUrl(a.heroImage)} alt="" className="absolute inset-0 -z-10 size-full" />
        <div className="absolute inset-0 -z-10 bg-green-deep/55" />
        <div className="container-x flex min-h-[60svh] flex-col items-center justify-center py-24 text-center md:min-h-[68svh]">
          {a.eyebrow && <span className="eyebrow mb-5">{a.eyebrow}</span>}
          <h1 className="max-w-[20ch] text-balance break-words font-serif text-[clamp(2.4rem,7vw,5.5rem)] font-light leading-[1]">{a.title}</h1>
          {a.text && <p className="mx-auto mt-6 max-w-xl text-sm font-light leading-relaxed text-cream/85 md:text-base">{a.text}</p>}
        </div>
      </section>

      {sections.map((s, i) => <Section key={i} s={s} i={i} />)}

      {!!a.values?.length && (
        <section className="section-y bg-surface"><div className="container-x">
          <div className="mb-12 text-center"><span className="eyebrow mb-3">What we stand for</span><h2 className="heading-xl">Our principles</h2></div>
          <Reveal className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
            {a.values.map((v, i) => (
              <div key={i} data-reveal className="text-center">
                <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="var(--c-gold)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-5" aria-hidden="true"><path d={ICONS[(v.icon as keyof typeof ICONS) in ICONS ? (v.icon as keyof typeof ICONS) : "leaf"]} /></svg>
                <h3 className="font-serif text-2xl">{v.title}</h3>
                <p className="mx-auto mt-2 max-w-[16rem] text-sm font-light text-muted">{v.text}</p>
              </div>
            ))}
          </Reveal>
        </div></section>
      )}

      {!!a.team?.length && (
        <section className="section-y"><div className="container-x">
          <div className="mb-12 text-center"><span className="eyebrow mb-3">The people</span><h2 className="heading-xl">Meet the team</h2></div>
          <Reveal className="grid grid-cols-2 gap-6 md:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] md:gap-8">
            {a.team.map((t, i) => (
              <div key={i} data-reveal className="text-center">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-line"><Art tone={TONES[i % 4]} src={imgUrl(t.image)} alt={t.name} className="size-full" /></div>
                <h3 className="mt-4 font-serif text-xl">{t.name}</h3>
                {t.role && <p className="text-xs uppercase tracking-[0.18em] text-muted">{t.role}</p>}
              </div>
            ))}
          </Reveal>
        </div></section>
      )}

      {a.ctaTitle && (
        <section className="bg-green py-16 text-center text-cream md:py-24"><div className="container-x max-w-2xl">
          <h2 className="heading-xl">{a.ctaTitle}</h2>
          {a.ctaText && <p className="mt-4 text-sm font-light text-cream/85 md:text-base">{a.ctaText}</p>}
          {a.ctaLabel && <Link href={safe(a.ctaHref)} className="btn-primary mt-8 !border-cream/60 !bg-cream !text-green hover:!bg-gold hover:!text-white">{a.ctaLabel}</Link>}
        </div></section>
      )}
    </>
  );
}

export default function AboutPage() {
  return <Suspense fallback={<div className="min-h-[70svh] animate-pulse bg-surface" />}><Content /></Suspense>;
}
