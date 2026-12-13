// Client-safe types and helpers (no server-only imports).
import { API_BASE_URL } from "@/app/constants";

export interface Pack { label: string; price: number; mrp?: number; stock: number; sku?: string }
export interface Product {
  _id: string; name: string; slug: string; images: string[]; minPrice: number; packs: Pack[];
  badge?: string; shortDescription?: string; description?: string; benefits?: string[]; ingredients?: string[];
  usage?: string; dosage?: string; precautions?: string; doshas?: string[];
  category?: { name: string; slug: string }; concerns?: { name: string; slug: string }[];
  ratingAvg?: number; ratingCount?: number;
}
export interface Taxo { _id: string; name: string; slug: string; image?: string; description?: string }
export interface Disease { _id: string; name: string; slug: string; image?: string; summary?: string; description?: string; symptoms?: string[]; tips?: string[]; concern?: { name: string; slug: string } }
export interface Doctor { _id: string; name: string; title?: string; experience?: string; specialities?: string[]; languages?: string[]; bio?: string; image?: string }
export interface Post { _id: string; title: string; slug: string; cover?: string; excerpt?: string; body?: string; publishedAt?: string; readMins?: number }
export interface Slide { image?: string; eyebrow?: string; title: string; text?: string; ctaLabel?: string; ctaHref?: string }
export interface Step { title: string; text?: string; image?: string }
export interface WhyItem { title: string; text?: string; icon?: string }
export interface DoshaItem { name: string; element?: string; text?: string; image?: string }
export interface StatItem { value: number; suffix?: string; label: string }
export interface Story { image?: string; text?: string; buttonLabel?: string; buttonHref?: string }

export interface AboutSection { layout?: "image-left" | "image-right" | "full" | "text"; eyebrow?: string; title?: string; text?: string; image?: string; buttonLabel?: string; buttonHref?: string }
export interface About {
  eyebrow?: string; title?: string; text?: string; heroImage?: string;
  sections?: AboutSection[]; values?: WhyItem[]; team?: { name: string; role?: string; image?: string }[];
  ctaTitle?: string; ctaText?: string; ctaLabel?: string; ctaHref?: string;
}

export interface PublicSettings {
  store: { name: string; address: string; phone: string; whatsapp: string; email: string; timings: string; mapEmbedUrl: string };
  licences: { ayush: string; gmp: string; fssai: string };
  homepage: {
    announcement: string;
    slides?: Slide[]; journey?: Step[]; why?: WhyItem[]; doshas?: DoshaItem[]; stats?: StatItem[]; story?: Story;
    copy?: Record<string, { eyebrow?: string; title?: string }>;
    heroImages?: string[]; journeyImages?: string[]; // legacy
  };
  socials: Record<string, string>;
  policies: Record<string, string>;
  about?: About;
}

export const imgUrl = (u?: string) => (!u ? undefined : u.startsWith("http") || u.startsWith("/generated/") ? u : `${API_BASE_URL}${u}`);

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
