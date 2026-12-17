import type { Metadata } from "next";
import { Suspense } from "react";
import ContactForm from "@/components/ContactForm";
import { Clock, MapPin, Mail, Phone } from "@/components/Icons";
import { getPublicSettings } from "@/lib/api";

export const metadata: Metadata = { title: "Contact", description: "Visit, call or write to Gopal Ayurvedic Center." };
export const instant = false;

/** Accepts a plain URL or a pasted <iframe ...> snippet; only Google Maps embeds are allowed. */
function embedSrc(raw: string | undefined, address: string | undefined) {
  const m = raw?.match(/src=["']([^"']+)["']/);
  const url = (m ? m[1] : raw ?? "").trim();
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && /(^|\.)google\.com$/.test(u.hostname) && u.pathname.startsWith("/maps")) return u.toString();
  } catch { /* fall through to the address-based map */ }
  return address ? `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=16&output=embed` : null;
}

async function Details() {
  const s = (await getPublicSettings())?.store;
  const src = embedSrc(s?.mapEmbedUrl, s?.address);
  const items = [
    { icon: <MapPin size={20} />, label: "Visit us", value: s?.address },
    { icon: <Phone size={20} />, label: "Call us", value: s?.phone, href: s?.phone ? `tel:${s.phone.replace(/[^\d+]/g, "")}` : undefined },
    { icon: <Mail size={20} />, label: "Email us", value: s?.email, href: s?.email ? `mailto:${s.email}` : undefined },
    { icon: <Clock size={20} />, label: "Opening hours", value: s?.timings },
  ].filter((i) => i.value);
  const directions = s?.address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address)}` : null;
  return (
    <div className="space-y-8 md:space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
        <div className="space-y-4">
          {items.length === 0 && <p className="text-sm text-muted">Our contact details will appear here soon.</p>}
          {items.map((i) => {
            const body = <><span className="grid size-11 shrink-0 place-items-center rounded-full bg-green text-cream">{i.icon}</span><span className="min-w-0"><span className="eyebrow mb-0.5">{i.label}</span><span className="block break-words text-sm font-light md:text-base">{i.value}</span></span></>;
            const cls = "card flex items-center gap-4 p-4 md:p-5";
            return i.href ? <a key={i.label} href={i.href} className={`${cls} transition-colors hover:border-gold`}>{body}</a> : <div key={i.label} className={cls}>{body}</div>;
          })}
        </div>
        <ContactForm />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="relative h-[22rem] md:h-[28rem]">
          {src ? <iframe title="Map showing our location" src={src} className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            : <p className="grid h-full place-items-center text-sm text-muted">Map coming soon</p>}
        </div>
        {(directions || s?.address) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white px-5 py-4">
            <p className="flex min-w-0 items-center gap-2 text-sm text-muted"><MapPin size={18} className="shrink-0 text-gold" /><span className="truncate">{s?.address}</span></p>
            {directions && <a href={directions} target="_blank" rel="noopener noreferrer" className="btn-primary !py-2.5">Get directions</a>}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <section className="section-y"><div className="container-x">
      <div className="mb-10 text-center md:mb-14"><span className="eyebrow mb-3">Get in touch</span><h1 className="heading-xl">Contact us</h1><p className="mx-auto mt-4 max-w-md text-sm font-light text-muted md:text-base">Questions about a product or an order? Write to us or visit the shop.</p></div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface" />}><Details /></Suspense>
    </div></section>
  );
}
