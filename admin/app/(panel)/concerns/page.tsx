"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { imgUrl } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Concerns" label="Catalogue" path="concerns" defaults={{ visible: true, order: 0 }}
      columns={[
        { label: "Name", render: (r) => <div className="flex items-center gap-3">{r.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgUrl(r.image)} alt="" className="size-10 rounded-full border border-line object-cover" /> : <span className="size-10 rounded-full border border-line bg-surface" />}<span className="font-medium">{r.name}</span></div> },
        { label: "Order", render: (r) => r.order },
        { label: "Status", render: (r) => <Badge tone={r.visible ? "green" : "muted"}>{r.visible ? "Visible" : "Hidden"}</Badge> },
      ]}
      fields={[
        { key: "name", label: "Name", type: "text", required: true },
        { key: "image", label: "Image", type: "image", help: "Centre the subject: it is cropped to a circle in the strip." },
        { key: "order", label: "Position (1 = first)", type: "number" },
        { key: "description", label: "Short line on the card", type: "textarea", rows: 2, help: "Shown under the concern name on the home page." },
        { key: "visible", label: "Visible", type: "checkbox", help: "Show on website" },
      ]}
    />
  );
}
