// Single source of truth for admin branding, theme and API config (mirrors the storefront).
export const BRAND_NAME = "Gopal";
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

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
  red: "#C8232C",
} as const;

export function themeCssVars(): Record<string, string> {
  return Object.fromEntries(Object.entries(THEME).map(([k, v]) => [`--c-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, v]));
}

export const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL ?? "http://localhost:3000";

import type { IconName } from "@/components/Icon";

export interface NavItem { href: string; label: string; perm: string; icon: IconName }
/** Sidebar, grouped. `perm` matches the backend @Perm() module name. */
export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: "Overview", items: [{ href: "/", label: "Dashboard", perm: "dashboard", icon: "dashboard" }] },
  { title: "Sales", items: [
    { href: "/orders", label: "Orders", perm: "orders", icon: "orders" },
    { href: "/customers", label: "Customers", perm: "customers", icon: "customers" },
    { href: "/messages", label: "Messages", perm: "customers", icon: "customers" },
    { href: "/coupons", label: "Coupons", perm: "coupons", icon: "coupons" },
    { href: "/reviews", label: "Reviews", perm: "reviews", icon: "reviews" },
  ] },
  { title: "Clinic", items: [
    { href: "/appointments", label: "Appointments", perm: "appointments", icon: "calendar" },
    { href: "/doctors", label: "Doctors", perm: "appointments", icon: "staff" },
    { href: "/diseases", label: "Diseases A–Z", perm: "categories", icon: "concerns" },
  ] },
  { title: "Catalogue", items: [
    { href: "/products", label: "Products", perm: "products", icon: "products" },
    { href: "/categories", label: "Categories", perm: "categories", icon: "categories" },
    { href: "/concerns", label: "Concerns", perm: "categories", icon: "concerns" },
    { href: "/inventory", label: "Inventory", perm: "inventory", icon: "inventory" },
  ] },
  { title: "Website", items: [
    { href: "/homepage", label: "Homepage content", perm: "settings", icon: "homepage" },
    { href: "/about", label: "About page", perm: "settings", icon: "blog" },
    { href: "/blog", label: "Blog", perm: "blog", icon: "blog" },
  ] },
  { title: "Insights", items: [{ href: "/analytics", label: "Analytics", perm: "reports", icon: "dashboard" }, { href: "/reports", label: "Reports", perm: "reports", icon: "reports" }] },
  { title: "Admin", items: [
    { href: "/settings", label: "Settings", perm: "settings", icon: "settings" },
    { href: "/audit", label: "Audit log", perm: "audit", icon: "audit" },
  ] },
];
export const NAV = NAV_GROUPS.flatMap((g) => g.items);
