import { cacheLife } from "next/cache";
import { API_BASE_URL } from "@/app/constants";
import type { Disease, Doctor, Post, Product, PublicSettings, Taxo } from "./types";

export * from "./types";

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    const r = await fetch(`${API_BASE_URL}${path}`);
    return r.ok ? ((await r.json()) as T) : fallback;
  } catch {
    return fallback; // backend unreachable: render an empty state instead of failing the page
  }
}

// Cached server-side reads (Cache Components). Short-lived so admin edits show up quickly.
export async function getCategories() {
  "use cache";
  cacheLife("minutes");
  return get<Taxo[]>("/categories", []);
}
export async function getConcerns() {
  "use cache";
  cacheLife("minutes");
  return get<Taxo[]>("/concerns", []);
}
export async function getProducts(query: string) {
  "use cache";
  cacheLife("minutes");
  return get<{ items: Product[]; total: number; page: number; pages: number }>(`/products?${query}`, { items: [], total: 0, page: 1, pages: 0 });
}
export async function getProduct(slug: string) {
  "use cache";
  cacheLife("minutes");
  return get<Product | null>(`/products/${encodeURIComponent(slug)}`, null);
}
export async function getReviews(slug: string) {
  "use cache";
  cacheLife("minutes");
  return get<{ name: string; rating: number; text?: string; images?: string[]; verified?: boolean; createdAt: string }[]>(`/products/${encodeURIComponent(slug)}/reviews`, []);
}
export async function getPosts() {
  "use cache";
  cacheLife("minutes");
  return get<Post[]>("/blog", []);
}
export async function getPost(slug: string) {
  "use cache";
  cacheLife("minutes");
  return get<Post | null>(`/blog/${encodeURIComponent(slug)}`, null);
}
export async function getPublicSettings() {
  "use cache";
  cacheLife("minutes");
  return get<PublicSettings | null>("/settings/public", null);
}
export async function getDiseases() {
  "use cache";
  cacheLife("minutes");
  return get<Disease[]>("/diseases", []);
}
export async function getDisease(slug: string) {
  "use cache";
  cacheLife("minutes");
  return get<Disease | null>(`/diseases/${encodeURIComponent(slug)}`, null);
}
export async function getDoctors() {
  "use cache";
  cacheLife("minutes");
  return get<Doctor[]>("/doctors", []);
}
