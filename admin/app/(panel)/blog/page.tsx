"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { fmtDate } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Blog" label="Content" path="blog" wide defaults={{ published: false }}
      columns={[
        { label: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
        { label: "Published", render: (r) => (r.publishedAt ? fmtDate(r.publishedAt) : "—") },
        { label: "Status", render: (r) => <Badge tone={r.published ? "green" : "muted"}>{r.published ? "Live" : "Draft"}</Badge> },
      ]}
      fields={[
        { key: "title", label: "Title", type: "text", required: true },
        { key: "cover", label: "Cover image", type: "image" },
        { key: "excerpt", label: "Excerpt", type: "textarea", rows: 2 },
        { key: "body", label: "Body", type: "textarea", rows: 14, help: "Plain text. Leave a blank line between paragraphs." },
        { key: "publishedAt", label: "Publish date", type: "date" },
        { key: "published", label: "Published", type: "checkbox", help: "Publish on website" },
      ]}
    />
  );
}
