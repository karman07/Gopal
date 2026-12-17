import Link from "next/link";
import { Suspense } from "react";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  BUSINESS,
  DISCLAIMER,
  NAV_LINKS,
  POLICY_LINKS,
} from "@/app/constants";
import { Clock, Mail, MapPin, Phone, SocialIcon } from "@/components/Icons";
import Logo from "@/components/Logo";
import { getPublicSettings } from "@/lib/api";

async function Details() {
  const s = await getPublicSettings();
  const store = { ...BUSINESS, ...(s?.store ?? {}) };
  const lic = { ...BUSINESS.licences, ...(s?.licences ?? {}) };
  const licences = [["AYUSH", lic.ayush], ["GMP", lic.gmp], ["FSSAI", lic.fssai]].filter(([, v]) => v);
  const socials = Object.entries({ ...BUSINESS.socials, ...(s?.socials ?? {}) }).filter(([, v]) => v);
  return (
    <>
      <ul className="space-y-3.5 text-sm font-light text-cream/80">
        {store.address && <li className="flex gap-3"><MapPin size={18} className="mt-0.5 shrink-0 text-gold" /><span>{store.address}</span></li>}
        {store.phone && <li><a href={`tel:${String(store.phone).replace(/[^\d+]/g, "")}`} className="flex gap-3 transition-colors hover:text-gold"><Phone size={18} className="mt-0.5 shrink-0 text-gold" /><span>{store.phone}</span></a></li>}
        {store.email && <li><a href={`mailto:${store.email}`} className="flex gap-3 break-all transition-colors hover:text-gold"><Mail size={18} className="mt-0.5 shrink-0 text-gold" /><span>{store.email}</span></a></li>}
        {store.timings && <li className="flex gap-3"><Clock size={18} className="mt-0.5 shrink-0 text-gold" /><span>{store.timings}</span></li>}
      </ul>
      {licences.length > 0 && (
        <ul className="mt-6 space-y-1 text-[11px] uppercase tracking-[0.2em] text-cream/60">
          {licences.map(([k, v]) => <li key={k}>{k}: {v}</li>)}
        </ul>
      )}
      {socials.length > 0 && (
        <ul className="mt-6 flex gap-3">
          {socials.map(([k, v]) => <li key={k}><a href={v as string} target="_blank" rel="noopener noreferrer" aria-label={k[0].toUpperCase() + k.slice(1)} className="grid size-10 place-items-center rounded-full border border-cream/25 text-cream transition-colors duration-300 hover:border-gold hover:bg-gold hover:text-green-deep"><SocialIcon name={k} size={18} /></a></li>)}
        </ul>
      )}
    </>
  );
}

export default function Footer() {
  return (
    <footer className="bg-green-deep text-cream">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] md:py-24">
        <div>
          <Logo variant="cream" height={56} />
          <p className="mt-5 max-w-xs text-sm font-light leading-relaxed text-cream/70">
            {BRAND_NAME} {BRAND_TAGLINE}. Traditional Ayurveda, prepared with care.
          </p>
        </div>

        <div>
          <span className="eyebrow mb-5">Explore</span>
          <ul className="space-y-3 text-sm font-light">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors duration-500 hover:text-gold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <span className="eyebrow mb-5">Policies</span>
          <ul className="space-y-3 text-sm font-light">
            {POLICY_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors duration-500 hover:text-gold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <span className="eyebrow mb-5">Visit & Contact</span>
          <Suspense fallback={null}><Details /></Suspense>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="container-x py-6 text-[11px] font-light leading-relaxed text-cream/60">
          <p className="max-w-4xl">{DISCLAIMER}</p>
          <p className="mt-3">
            © {BRAND_NAME} {BRAND_TAGLINE}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
