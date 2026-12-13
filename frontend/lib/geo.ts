"use client";

/** Free, key-less location helpers: country list + dial codes (countries.dev, restcountries as backup) and place search (OpenStreetMap Nominatim). */

export interface Country { name: string; code: string; dial: string; flag: string }

const FALLBACK: Country[] = [
  { name: "India", code: "IN", dial: "+91", flag: "🇮🇳" },
  { name: "United States", code: "US", dial: "+1", flag: "🇺🇸" },
  { name: "United Kingdom", code: "GB", dial: "+44", flag: "🇬🇧" },
  { name: "United Arab Emirates", code: "AE", dial: "+971", flag: "🇦🇪" },
  { name: "Singapore", code: "SG", dial: "+65", flag: "🇸🇬" },
  { name: "Australia", code: "AU", dial: "+61", flag: "🇦🇺" },
  { name: "Canada", code: "CA", dial: "+1", flag: "🇨🇦" },
];

const KEY = "gopal-countries-v2";
let memo: Promise<Country[]> | null = null;

export function getCountries(): Promise<Country[]> {
  memo ??= (async () => {
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) ?? "null") as { at: number; list: Country[] } | null;
      if (cached && Date.now() - cached.at < 7 * 864e5) return cached.list;
    } catch { /* ignore */ }
    const finish = (list: Country[]) => {
      if (list.length < 50) throw new Error("short list");
      try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), list })); } catch { /* quota */ }
      return list;
    };
    try {
      // primary: countries.dev (name, alpha2Code, flag, callingCodes)
      const r = await fetch("https://countries.dev/countries?fields=name,alpha2Code,flag,callingCodes&sort=name");
      if (!r.ok) throw new Error(String(r.status));
      const raw = (await r.json()) as { name: string; alpha2Code: string; flag?: string; callingCodes?: string[] }[];
      return finish(raw
        .filter((c) => c.callingCodes?.[0])
        .map((c) => ({ name: c.name, code: c.alpha2Code, dial: `+${c.callingCodes![0].replace(/\D/g, "")}`, flag: c.flag ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name)));
    } catch { /* try the backup source */ }
    try {
      // backup: restcountries.com
      const r = await fetch("https://restcountries.com/v3.1/all?fields=name,cca2,idd,flag");
      if (!r.ok) throw new Error(String(r.status));
      const raw = (await r.json()) as { name: { common: string }; cca2: string; idd?: { root?: string; suffixes?: string[] }; flag?: string }[];
      return finish(raw
        .filter((c) => c.idd?.root)
        .map((c) => ({ name: c.name.common, code: c.cca2, dial: `${c.idd!.root}${c.idd!.suffixes?.length === 1 ? c.idd!.suffixes[0] : ""}`, flag: c.flag ?? "" }))
        .sort((a, b) => a.name.localeCompare(b.name)));
    } catch {
      return FALLBACK;
    }
  })();
  return memo;
}

export interface Place { label: string; line1: string; city: string; state: string; country: string; pincode: string }

type Raw = { display_name: string; address?: Record<string, string> };
function toPlace(p: Raw): Place {
  const a = p.address ?? {};
  const line1 = [a.house_number, a.road ?? a.neighbourhood ?? a.suburb ?? a.hamlet].filter(Boolean).join(" ");
  return {
    label: p.display_name,
    line1,
    city: a.city ?? a.town ?? a.village ?? a.city_district ?? a.county ?? "",
    state: a.state ?? a.state_district ?? "",
    country: a.country ?? "",
    pincode: a.postcode ?? "",
  };
}

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=en&q=${encodeURIComponent(q)}`, { signal });
  if (!r.ok) return [];
  return ((await r.json()) as Raw[]).map(toPlace);
}

/** Turns coordinates into an address (Nominatim reverse geocoding). */
export async function reverseGeocode(lat: number, lon: number): Promise<Place | null> {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&zoom=18&lat=${lat}&lon=${lon}`);
  if (!r.ok) return null;
  const p = (await r.json()) as Raw & { error?: string };
  return p.error ? null : toPlace(p);
}

/** Asks the browser for the current position. Only called from a button click. */
export function currentPosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Your browser does not support location."));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(new Error(e.code === e.PERMISSION_DENIED ? "Location permission was denied. You can search for your address instead." : "Could not get your location. Please search for your address instead.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
}
