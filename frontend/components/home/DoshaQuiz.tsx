"use client";

import Link from "next/link";
import { useState } from "react";
import { DOSHAS } from "@/lib/content";

type D = "vata" | "pitta" | "kapha";
const QUESTIONS: { q: string; a: [string, D][] }[] = [
  { q: "Your body frame is usually…", a: [["Slim, light", "vata"], ["Medium, athletic", "pitta"], ["Broad, sturdy", "kapha"]] },
  { q: "Your skin tends to be…", a: [["Dry or rough", "vata"], ["Warm, sensitive", "pitta"], ["Soft, oily", "kapha"]] },
  { q: "Your appetite is…", a: [["Irregular", "vata"], ["Strong, sharp", "pitta"], ["Steady, slow", "kapha"]] },
  { q: "Under stress you tend to feel…", a: [["Anxious, scattered", "vata"], ["Irritable, intense", "pitta"], ["Withdrawn, heavy", "kapha"]] },
  { q: "Your sleep is…", a: [["Light, easily broken", "vata"], ["Moderate, vivid", "pitta"], ["Deep, long", "kapha"]] },
  { q: "You prefer weather that is…", a: [["Warm", "vata"], ["Cool", "pitta"], ["Dry and warm", "kapha"]] },
];

export default function DoshaQuiz({ onNavigate }: { onNavigate?: () => void } = {}) {
  const [answers, setAnswers] = useState<D[]>([]);
  const step = answers.length;
  if (step >= QUESTIONS.length) {
    const tally = answers.reduce<Record<D, number>>((t, a) => ({ ...t, [a]: t[a] + 1 }), { vata: 0, pitta: 0, kapha: 0 });
    const lead = (Object.keys(tally) as D[]).sort((a, b) => tally[b] - tally[a])[0];
    const info = DOSHAS.find((d) => d.name.toLowerCase() === lead)!;
    return (
      <div className="card p-6 text-center sm:p-8">
        <span className="eyebrow mb-2">Your result</span>
        <h2 className="font-serif text-5xl font-light">{info.name}</h2>
        <p className="mx-auto mt-3 max-w-sm text-sm font-light text-muted">{info.text}</p>
        <p className="mt-4 text-[11px] text-muted">This quiz is a light-hearted guide, not a diagnosis. Consult a qualified practitioner for personal advice.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/products?dosha=${lead}`} className="btn-primary" onClick={onNavigate}>See suited products</Link>
          <button className="btn-secondary" onClick={() => setAnswers([])}>Retake</button>
        </div>
      </div>
    );
  }
  const cur = QUESTIONS[step];
  return (
    <div className="card p-6 sm:p-8">
      <p className="eyebrow mb-3">Question {step + 1} of {QUESTIONS.length}</p>
      <h2 className="font-serif text-3xl font-light">{cur.q}</h2>
      <div className="mt-6 grid gap-3">
        {cur.a.map(([label, d]) => <button key={label} className="rounded-full border border-line bg-white px-6 py-3.5 text-left text-sm transition-colors duration-500 hover:border-gold" onClick={() => setAnswers([...answers, d])}>{label}</button>)}
      </div>
    </div>
  );
}
