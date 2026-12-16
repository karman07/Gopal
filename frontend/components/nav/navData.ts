"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { Disease, Product, Taxo } from "@/lib/types";

export interface NavData { categories: Taxo[]; concerns: Taxo[]; diseases: Disease[]; featured: Product[] }
let cache: NavData | null = null;
let pending: Promise<NavData> | null = null;

function load() {
  pending ??= Promise.all([
    api<Taxo[]>("/categories").catch(() => []),
    api<Taxo[]>("/concerns").catch(() => []),
    api<Disease[]>("/diseases").catch(() => []),
    api<{ items: Product[] }>("/products?bestSeller=true&limit=3").then((r) => r.items).catch(() => []),
  ]).then(([categories, concerns, diseases, featured]) => (cache = { categories, concerns, diseases, featured }));
  return pending;
}

/** Categories, concerns and best sellers for the menus, fetched once per page load. */
export function useNavData() {
  const [data, setData] = useState<NavData | null>(cache);
  useEffect(() => { if (!cache) load().then(setData); }, []);
  return data;
}
