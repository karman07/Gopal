import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileGate } from "@/components/account/Gates";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const instant = false;

export default function ProfilePage() {
  return (
    <section className="section-y"><div className="container-x max-w-5xl">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><ProfileGate /></Suspense>
    </div></section>
  );
}
