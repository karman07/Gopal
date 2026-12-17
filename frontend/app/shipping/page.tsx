import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { POLICY_TITLES } from "@/lib/policies";

export const metadata: Metadata = { title: POLICY_TITLES.shipping };

export default function Page() {
  return <PolicyPage slug="shipping" />;
}
