import type { Metadata } from "next";
import { WishlistGate } from "@/components/account/Gates";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default function WishlistPage() {
  return (
    <section className="section-y"><div className="container-x">
      <h1 className="heading-xl mb-8 text-center">Wishlist</h1>
      <WishlistGate />
    </div></section>
  );
}
