import { API_BASE_URL, FRONTEND_URL } from "@/app/constants";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; token?: string | null; raw?: boolean } = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers: { ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}), ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  if (opts.raw) {
    if (!res.ok) throw new ApiError(`Request failed (${res.status})`, res.status);
    return (await res.blob()) as T;
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const m = data?.message;
    throw new ApiError(Array.isArray(m) ? m.join(", ") : (m ?? "Something went wrong"), res.status);
  }
  return data as T;
}

export async function uploadImage(file: File, token: string): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${API_BASE_URL}/admin/uploads`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.message ?? "Upload failed", res.status);
  return data.url as string;
}

// Uploads live on the API; generated sample images ship with the storefront.
export const imgUrl = (u?: string) => (!u ? undefined : u.startsWith("http") ? u : u.startsWith("/generated/") ? `${FRONTEND_URL}${u}` : `${API_BASE_URL}${u}`);
export const rupees = (n: number) => `₹${Math.round(n ?? 0).toLocaleString("en-IN")}`;
export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");
