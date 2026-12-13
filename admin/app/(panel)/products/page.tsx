"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { imgUrl, rupees } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Products" label="Catalogue" path="products" wide
      defaults={{ visible: true, packs: [{ label: "50g", price: 0, stock: 0 }], images: [], doshas: [], concerns: [] }}
      columns={[
        { label: "Product", render: (r) => <div className="flex items-center gap-3">{r.images?.[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgUrl(r.images[0])} alt="" className="size-10 rounded-lg border border-line object-cover" /> : <span className="size-10 rounded-lg border border-line bg-surface" />}<span className="font-medium">{r.name}{r.demo && <span className="ml-2"><Badge tone="muted">Demo</Badge></span>}</span></div> },
        { label: "Category", render: (r) => r.category?.name ?? "—" },
        { label: "From", render: (r) => rupees(r.minPrice) },
        { label: "Stock", render: (r) => r.packs?.reduce((n: number, p: any) => n + p.stock, 0) },
        { label: "Status", render: (r) => <Badge tone={r.visible ? "green" : "muted"}>{r.visible ? "Visible" : "Hidden"}</Badge> },
      ]}
      fields={[
        { key: "name", label: "Name", type: "text", required: true },
        { key: "sku", label: "SKU", type: "text" },
        { key: "category", label: "Category", type: "ref", refPath: "categories" },
        { key: "badge", label: "Corner badge", type: "text", help: "e.g. Bestseller, New" },
        { key: "images", label: "Images (first is the cover)", type: "images" },
        { key: "shortDescription", label: "Short description", type: "textarea", rows: 2 },
        { key: "description", label: "Description", type: "textarea", rows: 4 },
        { key: "packs", label: "Pack sizes, price & stock", type: "packs" },
        { key: "concerns", label: "Concerns", type: "multiref", refPath: "concerns" },
        { key: "doshas", label: "Dosha suitability", type: "multicheck", options: ["vata", "pitta", "kapha"].map((d) => ({ value: d, label: d })) },
        { key: "benefits", label: "Benefits", type: "tags", help: "Use 'traditionally used to support…'. Never claim to cure or treat." },
        { key: "ingredients", label: "Ingredients", type: "tags" },
        { key: "usage", label: "How to use", type: "textarea", rows: 2 },
        { key: "dosage", label: "Dosage", type: "textarea", rows: 2 },
        { key: "precautions", label: "Precautions", type: "textarea", rows: 2 },
        { key: "visible", label: "Visible on website", type: "checkbox", help: "Show on website" },
        { key: "featured", label: "Featured", type: "checkbox", help: "Featured" },
        { key: "bestSeller", label: "Best seller", type: "checkbox", help: "Show in Best sellers" },
      ]}
    />
  );
}
