"use client";

import Resource from "@/components/Resource";
import { Badge } from "@/components/ui";
import { rupees, fmtDate } from "@/lib/api";

export default function Page() {
  return (
    <Resource title="Coupons" label="Marketing" path="coupons" defaults={{ type: "percent", active: true, minOrder: 0 }}
      columns={[
        { label: "Code", render: (r) => <b>{r.code}</b> },
        { label: "Discount", render: (r) => (r.type === "percent" ? `${r.value}%${r.maxDiscount ? ` (max ${rupees(r.maxDiscount)})` : ""}` : rupees(r.value)) },
        { label: "Min order", render: (r) => rupees(r.minOrder) },
        { label: "Used", render: (r) => `${r.used}${r.usageLimit ? ` / ${r.usageLimit}` : ""}` },
        { label: "Expires", render: (r) => (r.expiresAt ? fmtDate(r.expiresAt) : "Never") },
        { label: "Status", render: (r) => <Badge tone={r.active ? "green" : "muted"}>{r.active ? "Active" : "Off"}</Badge> },
      ]}
      fields={[
        { key: "code", label: "Code", type: "text", required: true },
        { key: "type", label: "Type", type: "select", options: [{ value: "percent", label: "Percent off" }, { value: "flat", label: "Flat ₹ off" }] },
        { key: "value", label: "Value", type: "number", required: true },
        { key: "minOrder", label: "Minimum order ₹", type: "number" },
        { key: "maxDiscount", label: "Max discount ₹ (percent only)", type: "number" },
        { key: "usageLimit", label: "Usage limit", type: "number" },
        { key: "expiresAt", label: "Expires", type: "date" },
        { key: "active", label: "Active", type: "checkbox", help: "Can be used" },
      ]}
    />
  );
}
