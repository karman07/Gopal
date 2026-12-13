// Single source of truth for brand, theme and API config.
// Never hard-code colours or URLs in components: read them from here
// (colours reach Tailwind through the CSS variables set in app/layout.tsx).

export const BRAND_NAME = "Gopal";
export const BRAND_TAGLINE = "Ayurvedic Center";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

export const THEME = {
  cream: "#F7F3E8",
  surface: "#FBF6EA",
  surface2: "#EFE8D6",
  line: "#E6E0CE",
  green: "#1F3D2B",
  greenHover: "#2F5D43",
  greenDeep: "#14291D",
  gold: "#B8975A",
  muted: "#6B7A6E",
  // Logo red: tiny accents (badges) only, never buttons.
  red: "#C8232C",
} as const;

export type ThemeKey = keyof typeof THEME;

/** Turns THEME into CSS custom properties: --c-cream, --c-green-hover, ... */
export function themeCssVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(THEME)) {
    const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    vars[`--c-${kebab}`] = value;
  }
  return vars;
}

export const ANNOUNCEMENT = "Free shipping on orders above ₹999 · Pure, traditional Ayurveda";

// Placeholders until the owner provides real details. Empty values are hidden in the UI.
export const BUSINESS = {
  address: "",
  phone: "",
  whatsapp: "",
  email: "",
  timings: "",
  licences: {
    ayush: "",
    gmp: "",
    fssai: "",
  },
  socials: {
    instagram: "",
    facebook: "",
    youtube: "",
  },
};

export const DISCLAIMER =
  "These statements have not been evaluated by FSSAI/AYUSH. Not intended to diagnose, treat or cure any disease. Consult a qualified practitioner.";

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Diseases A–Z", href: "/diseases" },
  { label: "Doctor Consultation", href: "/consultation" },
  { label: "Journal", href: "/blog" },
  { label: "Our Story", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export const BOTTOM_NAV = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Shop", href: "/products", icon: "shop" },
  { label: "Cart", href: "/cart", icon: "cart" },
  { label: "Profile", href: "/profile", icon: "user" },
] as const;

export const POLICY_LINKS = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Refund", href: "/refund" },
  { label: "Cancellation", href: "/cancellation" },
  { label: "Shipping", href: "/shipping" },
] as const;
