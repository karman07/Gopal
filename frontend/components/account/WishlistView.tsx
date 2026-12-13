"use client";

import { useEffect, useState } from "react";
import EmptyState from "@/components/EmptyState";
import ProductCard from "@/components/shop/ProductCard";
import type { Product } from "@/lib/types";
import { api } from "@/lib/client";
import { useAppSelector } from "@/store/hooks";

export default function WishlistView({ token }: { token: string }) {
  const ids = useAppSelector((s) => s.wishlist.ids);
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => { api<Product[]>("/me/wishlist", { token }).then(setItems).catch(() => setItems([])); }, [token]);
  if (!items) return <div className="h-60 animate-pulse rounded-2xl bg-surface" />;
  const shown = items.filter((p) => ids.includes(p._id));
  if (!shown.length) return <EmptyState kind="wishlist" title="Your wishlist is empty" text="Tap the heart on any product to save it here for later." cta="Discover products" />;
  return <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{shown.map((p) => <ProductCard key={p._id} product={p} />)}</div>;
}
