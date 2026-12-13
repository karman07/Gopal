"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";

export default function ProductTabs({ product }: { product: Product }) {
  const tabs = [
    { id: "benefits", label: "Benefits", body: product.benefits?.length ? <ul className="list-disc space-y-2 pl-5">{product.benefits.map((b) => <li key={b}>{b}</li>)}</ul> : null },
    { id: "ingredients", label: "Ingredients", body: product.ingredients?.length ? <ul className="list-disc space-y-2 pl-5">{product.ingredients.map((b) => <li key={b}>{b}</li>)}</ul> : null },
    { id: "usage", label: "How to use", body: product.usage ? <p>{product.usage}</p> : null },
    { id: "dosage", label: "Dosage", body: product.dosage ? <p>{product.dosage}</p> : null },
    { id: "precautions", label: "Precautions", body: product.precautions ? <p>{product.precautions}</p> : null },
  ].filter((t) => t.body);
  const [active, setActive] = useState(tabs[0]?.id);
  if (!tabs.length) return null;
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-x-8 gap-y-2 border-b border-line">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === cur.id} onClick={() => setActive(t.id)}
            className={`-mb-px border-b-2 pb-3 text-[11px] font-medium uppercase tracking-[0.2em] transition-colors duration-500 ${t.id === cur.id ? "border-gold text-green" : "border-transparent text-muted hover:text-green"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="pt-6 text-sm font-light leading-relaxed text-green/90">{cur.body}</div>
    </div>
  );
}
