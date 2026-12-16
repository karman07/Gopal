import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { GeoService } from './geo.service.js';
import { SettingsService } from './settings.service.js';

export interface CartLine { productId: string; packLabel: string; qty: number }

@Injectable()
export class PricingService {
  constructor(
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('Coupon') private readonly coupons: Model<any>,
    private readonly settings: SettingsService,
    private readonly geo: GeoService,
  ) {}

  async deliveryCharge(pincode: string | undefined, subtotal: number): Promise<{ zone: string | null; charge: number; serviceable: boolean; distanceKm: number | null; reason?: string }> {
    const cfg = await this.settings.get<any>('delivery');
    const pin = pincode ?? '';

    // 1) distance tiers, when the shop's origin pincode and the customer's pincode can both be located
    if (cfg.mode !== 'zones' && cfg.originPincode && /^\d{6}$/.test(pin)) {
      const km = await this.geo.distanceKm(String(cfg.originPincode), pin);
      if (km != null) {
        const tiers = [...(cfg.tiers ?? [])].sort((a: any, b: any) => a.uptoKm - b.uptoKm);
        if (tiers.length) {
          const tier = tiers.find((t: any) => km <= t.uptoKm);
          if (!tier) return { zone: null, charge: 0, serviceable: false, distanceKm: km, reason: `Sorry, we do not deliver beyond ${tiers[tiers.length - 1].uptoKm} km yet` };
          const free = cfg.freeAbove != null && subtotal >= cfg.freeAbove;
          return { zone: `Up to ${tier.uptoKm} km`, charge: free ? 0 : tier.charge, serviceable: true, distanceKm: km };
        }
      }
    }

    // 2) fallback: pincode-prefix zones (longest matching prefix wins; '' is the catch-all)
    const zone = [...(cfg.zones ?? [])]
      .map((z: any) => ({ z, len: Math.max(-1, ...z.pincodePrefixes.filter((p: string) => pin.startsWith(p)).map((p: string) => p.length)) }))
      .filter((x: any) => x.len >= 0)
      .sort((a: any, b: any) => b.len - a.len)[0]?.z;
    if (!zone) return { zone: null, charge: 0, serviceable: false, distanceKm: null };
    const free = zone.freeAbove != null && subtotal >= zone.freeAbove;
    return { zone: zone.name, charge: free ? 0 : zone.charge, serviceable: true, distanceKm: null };
  }

  async applyCoupon(code: string | undefined, subtotal: number, email?: string) {
    if (!code) return { discount: 0, coupon: null as any };
    const c = await this.coupons.findOne({ code: code.toUpperCase(), active: true }).lean();
    if (!c) throw new BadRequestException('Invalid coupon');
    if (c.forEmail && email !== undefined && c.forEmail !== email.toLowerCase()) throw new BadRequestException('This coupon was issued to another customer');
    if (c.expiresAt && c.expiresAt < new Date()) throw new BadRequestException('Coupon has expired');
    if (c.usageLimit != null && c.used >= c.usageLimit) throw new BadRequestException('Coupon usage limit reached');
    if (subtotal < (c.minOrder ?? 0)) throw new BadRequestException(`Minimum order ₹${c.minOrder} for this coupon`);
    let discount = c.type === 'percent' ? (subtotal * c.value) / 100 : c.value;
    if (c.maxDiscount != null) discount = Math.min(discount, c.maxDiscount);
    discount = Math.min(Math.round(discount), subtotal);
    return { discount, coupon: c };
  }

  /** Server-side pricing: never trusts prices sent by the client. */
  async price(lines: CartLine[], opts: { pincode?: string; couponCode?: string; email?: string }) {
    if (!lines.length) throw new BadRequestException('Cart is empty');
    const prods = await this.products.find({ _id: { $in: lines.map((l) => l.productId) }, visible: true }).lean();
    const byId = new Map(prods.map((p) => [String(p._id), p]));
    const items = lines.map((l) => {
      const p = byId.get(l.productId);
      if (!p) throw new BadRequestException('A product in your cart is no longer available');
      const pack = p.packs.find((x: any) => x.label === l.packLabel);
      if (!pack) throw new BadRequestException(`Pack not found for ${p.name}`);
      if (pack.stock < l.qty) throw new BadRequestException(`Only ${pack.stock} left of ${p.name} (${pack.label})`);
      return { product: p._id, packLabel: pack.label, name: p.name, image: p.images?.[0], price: pack.price, qty: l.qty };
    });
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const { discount, coupon } = await this.applyCoupon(opts.couponCode, subtotal, opts.email);
    const del = await this.deliveryCharge(opts.pincode, subtotal - discount);
    if (!del.serviceable) throw new BadRequestException(del.reason ?? 'Delivery is not available for this pincode');
    const total = Math.round(subtotal - discount + del.charge);
    return { items, subtotal, discount, delivery: del.charge, distanceKm: del.distanceKm, total, coupon };
  }
}
