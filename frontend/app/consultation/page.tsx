import SmartImg from "@/components/ui/SmartImg";
import type { Metadata } from "next";
import { Suspense } from "react";
import BookingForm from "@/components/clinic/BookingForm";
import { getDoctors } from "@/lib/api";
import { imgUrl } from "@/lib/types";

export const metadata: Metadata = { title: "Doctor Consultation", description: "Book an appointment with an experienced Ayurvedic vaidya, by phone, video or at the clinic." };
export const instant = false;

const STEPS = [["Choose a day and time", "Pick a free slot, Monday to Saturday."], ["Share your concern", "Tell us your symptoms and how you prefer to consult."], ["Get confirmed", "We confirm by email, then your vaidya speaks with you and shares a plan."]];
const FAQ = [
  ["How much does a consultation cost?", "Our team confirms the fee when they contact you. There is no payment at booking."],
  ["Can I consult from another city?", "Yes. Phone and video consultations work from anywhere in India."],
  ["Can I change or cancel my slot?", "Reply to the confirmation email or call us, and we will reschedule."],
  ["Will I get medicines?", "Your vaidya may suggest products from our range along with diet and lifestyle advice."],
];

async function Doctors() {
  const docs = await getDoctors();
  return (
    <>
      {docs.length > 0 && (
        <div className="mb-14">
          <h2 className="mb-6 text-center font-serif text-3xl">Our vaidyas</h2>
          <ul className="grid gap-5 md:grid-cols-3">
            {docs.map((d) => (
              <li key={d._id} className="card overflow-hidden">
                <div className="aspect-[4/3] bg-surface">{d.image && <SmartImg src={imgUrl(d.image)} alt={d.name} loading="lazy" className="size-full object-cover" />}</div>
                <div className="p-5">
                  <p className="font-serif text-2xl">{d.name}</p>
                  <p className="text-xs text-muted">{[d.title, d.experience].filter(Boolean).join(" · ")}</p>
                  {!!d.specialities?.length && <div className="mt-3 flex flex-wrap gap-1.5">{d.specialities.map((s) => <span key={s} className="rounded-full bg-surface px-2.5 py-1 text-[10px] uppercase tracking-wider text-green">{s}</span>)}</div>}
                  {d.bio && <p className="mt-3 text-sm text-muted">{d.bio}</p>}
                  {!!d.languages?.length && <p className="mt-3 text-xs text-muted">Speaks {d.languages.join(", ")}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-10 lg:grid-cols-5">
        <aside className="lg:col-span-2">
          <ol className="space-y-6">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-green font-serif text-lg text-cream">{i + 1}</span><span><span className="block font-serif text-xl">{t}</span><span className="text-sm text-muted">{d}</span></span></li>
            ))}
          </ol>
          <div className="mt-10 space-y-3">
            <h2 className="font-serif text-2xl">Questions</h2>
            {FAQ.map(([q, a]) => <details key={q} className="rounded-xl border border-line bg-white px-4 py-3 text-sm"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-muted">{a}</p></details>)}
          </div>
        </aside>
        <div className="lg:col-span-3"><Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><BookingForm doctors={docs} /></Suspense></div>
      </div>
    </>
  );
}

export default function ConsultationPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-green-deep text-cream">
        <SmartImg src="/generated/about-hero.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
        <div className="container-x py-16 text-center md:py-24">
          <span className="eyebrow mb-3 !text-gold">Ask the vaidya</span>
          <h1 className="heading-xl !text-cream">Book a Doctor Consultation</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-cream/80">Personal guidance from experienced Ayurvedic practitioners for chronic and everyday concerns, by phone, video or in person.</p>
          <div className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-x-8 gap-y-2 text-xs uppercase tracking-[0.18em] text-cream/70"><span>✓ Experienced vaidyas</span><span>✓ Personalised plan</span><span>✓ Confirmation by email</span></div>
        </div>
      </section>
      <section className="section-y"><div className="container-x"><Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}><Doctors /></Suspense></div></section>
    </>
  );
}
