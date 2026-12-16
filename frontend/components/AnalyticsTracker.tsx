"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

/** Records one page view per route change. */
export default function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => { track({ type: "pageview", path: pathname }); }, [pathname]);
  return null;
}
