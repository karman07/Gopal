"use client";
import { track } from "@/lib/track";

import Icon from "@/components/Icon";
import { api } from "@/lib/client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { openAuth, toggleLocal } from "@/store/slices";

export default function WishlistButton({ productId, className = "" }: { productId: string; className?: string }) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const on = useAppSelector((s) => s.wishlist.ids.includes(productId));
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      className={`grid size-9 place-items-center rounded-full bg-cream/90 transition-colors duration-500 hover:text-gold ${on ? "text-logo-red" : "text-green"} ${className}`}
      onClick={async () => {
        if (!token) return void dispatch(openAuth());
        dispatch(toggleLocal(productId));
        try {
          await api(`/me/wishlist/${productId}`, { method: "POST", token });
          if (!on) track({ type: "event", name: "wishlist_add" });
        } catch {
          dispatch(toggleLocal(productId)); // roll back
        }
      }}
    >
      <Icon name="heart" size={18} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
