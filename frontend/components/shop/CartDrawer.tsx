"use client";

import Icon from "@/components/Icon";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeCart } from "@/store/slices";
import { useEffect } from "react";
import CartLines from "./CartLines";

export default function CartDrawer() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.cart.open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dispatch(closeCart());
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, dispatch]);

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-green-deep/50 transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} onClick={() => dispatch(closeCart())} />
      <aside role="dialog" aria-label="Cart" className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream transition-transform duration-500 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-serif text-2xl">Your cart</h2>
          <button aria-label="Close cart" onClick={() => dispatch(closeCart())}><Icon name="close" size={22} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-2" data-lenis-prevent>
          <CartLines onNavigate={() => dispatch(closeCart())} />
        </div>
      </aside>
    </div>
  );
}
