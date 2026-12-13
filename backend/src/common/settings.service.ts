import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

export const DEFAULTS: Record<string, any> = {
  store: { name: 'Gopal Ayurvedic Center', address: '', phone: '', whatsapp: '', email: '', timings: '', mapEmbedUrl: '' },
  licences: { ayush: '', gmp: '', fssai: '' },
  gst: { number: '', ratePercent: 0 },
  // mode 'distance': charge by road distance from originPincode to the customer's pincode (tiers).
  // 'zones' (or a pincode that cannot be located) falls back to the pincode-prefix zones below.
  delivery: {
    mode: 'distance',
    originPincode: '110006',
    freeAbove: 999,
    tiers: [
      { uptoKm: 10, charge: 30 },
      { uptoKm: 50, charge: 50 },
      { uptoKm: 250, charge: 70 },
      { uptoKm: 750, charge: 90 },
      { uptoKm: 1500, charge: 120 },
      { uptoKm: 4000, charge: 160 },
    ],
    zones: [{ name: 'All India', pincodePrefixes: [''], charge: 60, freeAbove: 999 }],
  },
  homepage: { announcement: 'Free shipping on orders above ₹999 · Pure, traditional Ayurveda', heroImages: [], featuredSections: [] },
  socials: { instagram: '', facebook: '', youtube: '' },
  policies: { privacy: '', terms: '', refund: '', cancellation: '', shipping: '' },
  about: {},
  integrations: { smtpHost: '', smtpPort: 587, smtpUser: '', whatsappNumber: '' },
};

export const PUBLIC_KEYS = ['store', 'licences', 'gst', 'homepage', 'socials', 'policies', 'about'];

@Injectable()
export class SettingsService {
  constructor(@InjectModel('Setting') private readonly model: Model<any>) {}

  async get<T = any>(key: string): Promise<T> {
    const doc = await this.model.findOne({ key }).lean();
    return { ...(DEFAULTS[key] ?? {}), ...((doc?.value as object) ?? {}) } as T;
  }

  async set(key: string, value: any) {
    await this.model.updateOne({ key }, { $set: { value } }, { upsert: true });
  }

  async publicSettings() {
    const out: Record<string, any> = {};
    for (const k of PUBLIC_KEYS) out[k] = await this.get(k);
    return out;
  }
}
