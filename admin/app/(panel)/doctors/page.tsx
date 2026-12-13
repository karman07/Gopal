"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { imgUrl } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Doctors" label="Clinic" path="doctors" defaults={{ visible: true, order: 0 }} description="Shown on the Doctor Consultation page and in the booking form."
      columns={[
        { label: "Name", render: (r) => <div className="flex items-center gap-3">{r.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgUrl(r.image)} alt="" className="size-10 rounded-full border border-line object-cover" /> : <span className="size-10 rounded-full border border-line bg-surface" />}<span><span className="block font-medium">{r.name}</span><span className="text-xs text-muted">{r.title}</span></span></div> },
        { label: "Experience", render: (r) => r.experience ?? "" },
        { label: "Status", render: (r) => <Badge tone={r.visible ? "green" : "muted"}>{r.visible ? "Visible" : "Hidden"}</Badge> },
      ]}
      fields={[
        { key: "name", label: "Name", type: "text", required: true },
        { key: "title", label: "Qualification", type: "text", help: "e.g. BAMS, MD (Ayurveda)" },
        { key: "experience", label: "Experience", type: "text", help: "e.g. 15 years" },
        { key: "image", label: "Photo", type: "image" },
        { key: "specialities", label: "Specialities", type: "tags" },
        { key: "languages", label: "Languages", type: "tags" },
        { key: "bio", label: "Short bio", type: "textarea", rows: 3 },
        { key: "order", label: "Position (1 = first)", type: "number" },
        { key: "visible", label: "Visible", type: "checkbox", help: "Show on website" },
      ]}
    />
  );
}
