import type { Metadata } from "next";
import { Suspense } from "react";
import MyAppointments from "@/components/clinic/MyAppointments";

export const metadata: Metadata = { title: "My appointments", robots: { index: false } };
export const instant = false;

export default function AppointmentsPage() {
  return (
    <section className="section-y"><div className="container-x max-w-2xl">
      <h1 className="heading-xl mb-2 text-center">My appointments</h1>
      <p className="mb-8 text-center text-sm text-muted">Track your consultation, get your meeting link, or ask to reschedule.</p>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}><MyAppointments /></Suspense>
    </div></section>
  );
}
