import type { Metadata } from "next";
import Checkout from "@/components/checkout/Checkout";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <section className="section-y">
      <div className="container-x">
        <h1 className="heading-xl mb-10">Checkout</h1>
        <Checkout />
      </div>
    </section>
  );
}
