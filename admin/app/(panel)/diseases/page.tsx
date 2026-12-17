"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { imgUrl } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Diseases" label="Clinic" path="diseases" wide defaults={{ visible: true, order: 0 }} addLabel="Add disease" description="The Diseases A–Z directory on the website."
      columns={[
        { label: "Name", render: (r) => <div className="flex items-center gap-3">{r.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgUrl(r.image)} alt="" className="size-10 rounded-lg border border-line object-cover" /> : <span className="size-10 rounded-lg border border-line bg-surface" />}<span className="font-medium">{r.name}</span></div> },
        { label: "Summary", render: (r) => <span className="line-clamp-1 max-w-sm text-muted">{r.summary}</span> },
        { label: "Status", render: (r) => <Badge tone={r.visible ? "green" : "muted"}>{r.visible ? "Visible" : "Hidden"}</Badge> },
      ]}
      fields={[
        { key: "name", label: "Name", type: "text", required: true },
        { key: "concern", label: "Health concern (links to its products)", type: "ref", refPath: "concerns" },
        { key: "image", label: "Image", type: "image" },
        { key: "summary", label: "One-line summary", type: "textarea", rows: 2 },
        { key: "description", label: "Description", type: "textarea", rows: 5 },
        { key: "symptoms", label: "Common signs", type: "tags" },
        { key: "tips", label: "Self-care tips", type: "tags" },
        { key: "visible", label: "Visible", type: "checkbox", help: "Show on website" },
      ]}
    />
  );
}
