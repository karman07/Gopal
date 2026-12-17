import { Suspense } from "react";
import RichText from "@/components/RichText";
import { getPublicSettings } from "@/lib/api";
import { POLICY_DEFAULTS, POLICY_TITLES } from "@/lib/policies";

async function Body({ slug }: { slug: string }) {
  const settings = await getPublicSettings();
  const text = settings?.policies?.[slug]?.trim() || POLICY_DEFAULTS[slug];
  return <RichText text={text} />;
}

export default function PolicyPage({ slug }: { slug: keyof typeof POLICY_TITLES }) {
  return (
    <section className="section-y"><div className="container-x max-w-3xl">
      <span className="eyebrow mb-3">Policies</span>
      <h1 className="heading-xl mb-8">{POLICY_TITLES[slug]}</h1>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-surface" />}><Body slug={slug} /></Suspense>
    </div></section>
  );
}
