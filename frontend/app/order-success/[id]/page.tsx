import type { Metadata } from "next";
import { Suspense } from "react";
import OrderSuccess from "@/components/checkout/OrderSuccess";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

async function Inner({ params }: { params: PageProps<"/order-success/[id]">["params"] }) {
  const { id } = await params;
  return <OrderSuccess id={id} />;
}

export default function Page(props: PageProps<"/order-success/[id]">) {
  return (
    <section className="section-y">
      <div className="container-x max-w-xl">
        <Suspense fallback={<div className="h-60 animate-pulse rounded-2xl bg-surface" />}><Inner params={props.params} /></Suspense>
      </div>
    </section>
  );
}
