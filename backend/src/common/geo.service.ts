import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

const ROAD_FACTOR = 1.25; // roads are longer than the straight line between two points

const haversineKm = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

/** Pincode -> coordinates (OpenStreetMap Nominatim, cached forever in MongoDB) and distances between pincodes. */
@Injectable()
export class GeoService {
  private readonly log = new Logger('Geo');
  private readonly memo = new Map<string, { lat: number; lon: number }>();
  private readonly misses = new Map<string, number>(); // pincode -> time of last failed lookup

  constructor(@InjectModel('PincodeGeo') private readonly cache: Model<any>) {}

  async coords(pin: string) {
    if (!/^\d{6}$/.test(pin)) return null;
    const hit = this.memo.get(pin);
    if (hit) return hit;
    const saved: any = await this.cache.findOne({ pin }).lean();
    if (saved) {
      const c = { lat: saved.lat, lon: saved.lon };
      this.memo.set(pin, c);
      return c;
    }
    if (Date.now() - (this.misses.get(pin) ?? 0) < 10 * 60 * 1000) return null; // do not hammer the service
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&postalcode=${pin}`, {
        headers: { 'User-Agent': 'GopalAyurveda-store/1.0 (delivery estimates)', 'Accept-Language': 'en' },
        signal: AbortSignal.timeout(6000),
      });
      const list: any[] = r.ok ? await r.json() : [];
      if (!list.length) throw new Error('no result');
      const c = { lat: Number(list[0].lat), lon: Number(list[0].lon) };
      await this.cache.updateOne({ pin }, { $set: { ...c, place: list[0].display_name } }, { upsert: true });
      this.memo.set(pin, c);
      return c;
    } catch (e) {
      this.misses.set(pin, Date.now());
      this.log.warn(`Could not locate pincode ${pin}: ${(e as Error).message}`);
      return null;
    }
  }

  /** Approximate road distance in whole km, or null when either pincode cannot be located. */
  async distanceKm(from: string, to: string) {
    if (from === to) return 0;
    const [a, b] = await Promise.all([this.coords(from), this.coords(to)]);
    if (!a || !b) return null;
    return Math.max(1, Math.round(haversineKm(a, b) * ROAD_FACTOR));
  }
}
