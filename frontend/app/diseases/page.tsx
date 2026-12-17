import type { Metadata } from "next";
import { Suspense } from "react";
import DiseaseDirectory from "@/components/clinic/DiseaseDirectory";
import { getDiseases } from "@/lib/api";

export const metadata: Metadata = { title: "Diseases A–Z", description: "Find Ayurvedic care by health condition, from Acidity to Weakness." };
export const instant = false;

async function List() {
  return <DiseaseDirectory diseases={await getDiseases()} />;
}

export default function DiseasesPage() {
  return (
    <section className="section-y">
      <div className="container-x">
        <div className="mb-10 text-center">
          <span className="eyebrow mb-3">Find care by condition</span>
          <h1 className="heading-xl">Diseases A–Z</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted">Learn about common conditions the Ayurvedic way, then see the products or book a consultation.</p>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><List /></Suspense>
      </div>
    </section>
  );
}
