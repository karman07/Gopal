import type { Metadata } from "next";
import { OrdersGate } from "@/components/account/Gates";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default function OrdersPage() {
  return (
    <section className="section-y"><div className="container-x max-w-2xl">
      <h1 className="heading-xl mb-8 text-center">My orders</h1>
      <OrdersGate />
    </div></section>
  );
}
