import type { Metadata } from "next";
import CartLines from "@/components/shop/CartLines";

export const metadata: Metadata = { title: "Your cart" };

export default function CartPage() {
  return (
    <section className="section-y">
      <div className="container-x max-w-2xl">
        <h1 className="heading-xl mb-8 text-center">Your cart</h1>
        <CartLines />
      </div>
    </section>
  );
}
