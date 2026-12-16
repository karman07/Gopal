"use client";

import { API_BASE_URL } from "@/app/constants";

const SID_KEY = "gopal.sid";

/** Anonymous visitor id kept in this browser only (no cookies, no IP stored). */
export function sessionId(): string {
  try {
    let id = localStorage.getItem(SID_KEY);
    if (!id) { id = crypto.randomUUID().replace(/-/g, ""); localStorage.setItem(SID_KEY, id); }
    return id;
  } catch { return "anon" + Math.random().toString(36).slice(2, 12); }
}

type TrackEvent = { type: "pageview" | "search" | "add_to_cart" | "chat_open" | "event"; path?: string; name?: string; meta?: Record<string, string | number | boolean> };

/** Fire-and-forget; never throws and never blocks the page. Respects Do Not Track. */
export function track(e: TrackEvent) {
  if (typeof window === "undefined" || navigator.doNotTrack === "1") return;
  try {
    const external = document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : undefined;
    const utm = new URLSearchParams(location.search).get("utm_source") ?? undefined;
    const auth = JSON.parse(localStorage.getItem("gopal.auth") ?? "null");
    fetch(`${API_BASE_URL}/track`, {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", ...(auth?.token ? { Authorization: `Bearer ${auth.token}` } : {}) },
      body: JSON.stringify({ sid: sessionId(), path: location.pathname, ...(e.type === "pageview" ? { referrer: external, utm } : {}), ...e }),
    }).catch(() => undefined);
  } catch { /* analytics must never break the site */ }
}
