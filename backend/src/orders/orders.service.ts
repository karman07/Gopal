import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Model } from 'mongoose';
import Razorpay from 'razorpay';
import { PricingService } from '../common/pricing.service.js';
import { SettingsService } from '../common/settings.service.js';
import { MailService } from '../common/mail.service.js';
import { randomCode } from '../common/security.js';

export interface CheckoutInput {
  items: { productId: string; packLabel: string; qty: number }[];
  couponCode?: string;
  address: { name: string; phone: string; email: string; line1: string; line2?: string; city: string; state: string; pincode: string };
}

@Injectable()
export class OrdersService {
  private rzp: Razorpay | null = null;

  constructor(
    @InjectModel('Order') readonly orders: Model<any>,
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('Coupon') private readonly coupons: Model<any>,
    @InjectModel('User') private readonly users: Model<any>,
    @InjectModel('StockMovement') private readonly movements: Model<any>,
    private readonly pricing: PricingService,
    private readonly settings: SettingsService,
    private readonly mail: MailService,
  ) {
    const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
    if (id && secret) this.rzp = new Razorpay({ key_id: id, key_secret: secret });
  }

  get razorpayEnabled() {
    return !!this.rzp;
  }

  async create(userId: string, input: CheckoutInput) {
    const priced = await this.pricing.price(input.items, { pincode: input.address.pincode, couponCode: input.couponCode });

    // reserve stock atomically, roll back if any line fails
    const reserved: typeof priced.items = [];
    try {
      for (const it of priced.items) {
        const res = await this.products.updateOne(
          { _id: it.product, packs: { $elemMatch: { label: it.packLabel, stock: { $gte: it.qty } } } },
          { $inc: { 'packs.$[p].stock': -it.qty } },
          { arrayFilters: [{ 'p.label': it.packLabel }] },
        );
        if (res.modifiedCount !== 1) throw new BadRequestException(`${it.name} (${it.packLabel}) just went out of stock`);
        reserved.push(it);
      }
    } catch (e) {
      await this.restockItems(reserved, 'checkout rollback');
      throw e;
    }

    const useRzp = this.razorpayEnabled;
    const order = await this.orders.create({
      number: `GP-${Date.now().toString(36).toUpperCase()}${randomCode(2)}`,
      user: userId,
      items: priced.items,
      subtotal: priced.subtotal,
      discount: priced.discount,
      delivery: priced.delivery,
      total: priced.total,
      coupon: priced.coupon?.code,
      address: input.address,
      paymentMode: useRzp ? 'razorpay' : 'manual',
      status: useRzp ? 'pending_payment' : 'placed',
      timeline: [{ status: useRzp ? 'pending_payment' : 'placed', note: useRzp ? 'Awaiting payment' : 'Order placed (confirmation by email)' }],
    });
    if (priced.coupon) await this.coupons.updateOne({ _id: priced.coupon._id }, { $inc: { used: 1 } });

    // keep the profile in sync after the order
    await this.users.updateOne(
      { _id: userId },
      { $set: { name: input.address.name, email: input.address.email.toLowerCase() } },
    );
    const user = await this.users.findById(userId).select('addresses').lean();
    if (!user?.addresses?.some((a: any) => a.line1 === input.address.line1 && a.pincode === input.address.pincode)) {
      await this.users.updateOne({ _id: userId }, { $push: { addresses: { ...input.address, label: 'Home' } } });
    }

    if (!useRzp) {
      void this.mail.orderReceived(order); // customer + admins; never blocks or fails the order
      return { order };
    }

    const rzpOrder = await this.rzp!.orders.create({ amount: order.total * 100, currency: 'INR', receipt: order.number });
    order.payment.razorpayOrderId = rzpOrder.id;
    await order.save();
    return { order, payment: { keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: rzpOrder.id, amount: order.total * 100, currency: 'INR' } };
  }

  verifySignature(orderId: string, paymentId: string, signature: string) {
    const expected = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET ?? '').update(`${orderId}|${paymentId}`).digest('hex');
    return this.safeEqual(expected, signature);
  }

  verifyWebhook(rawBody: Buffer, signature: string) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) return false;
    return this.safeEqual(createHmac('sha256', secret).update(rawBody).digest('hex'), signature);
  }

  private safeEqual(a: string, b: string) {
    const x = Buffer.from(a);
    const y = Buffer.from(b ?? '');
    return x.length === y.length && timingSafeEqual(x, y);
  }

  async markPaid(razorpayOrderId: string, paymentId: string) {
    const order = await this.orders.findOne({ 'payment.razorpayOrderId': razorpayOrderId });
    if (!order) throw new NotFoundException('Order not found');
    if (order.payment.status === 'paid') return order; // idempotent: webhook and client verify both land here
    order.payment.status = 'paid';
    order.payment.paymentId = paymentId;
    if (order.status === 'pending_payment') {
      order.status = 'placed';
      order.timeline.push({ status: 'placed', note: 'Payment received' });
    }
    const saved = await order.save();
    void this.mail.orderReceived(saved);
    return saved;
  }

  async restockItems(items: { product: any; packLabel: string; qty: number }[], reason: string) {
    for (const it of items) {
      await this.products.updateOne({ _id: it.product }, { $inc: { 'packs.$[p].stock': it.qty } }, { arrayFilters: [{ 'p.label': it.packLabel }] });
      await this.movements.create({ product: it.product, packLabel: it.packLabel, delta: it.qty, reason });
    }
  }

  /** Cancel an order (customer: before shipping; admin: anytime before delivery) and release stock. */
  async cancel(orderId: string, opts: { userId?: string; refund?: boolean; note?: string }) {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (opts.userId && String(order.user) !== opts.userId) throw new ForbiddenException();
    if (['cancelled', 'refunded', 'delivered'].includes(order.status)) throw new BadRequestException(`Order is already ${order.status}`);
    if (opts.userId && !['pending_payment', 'placed'].includes(order.status)) throw new BadRequestException('Order can no longer be cancelled');

    await this.restockItems(order.items, `cancel ${order.number}`);
    let status = 'cancelled';
    if (opts.refund && order.payment.status === 'paid') {
      if (!this.rzp || !order.payment.paymentId) throw new BadRequestException('Refund is not possible: Razorpay is not configured');
      const refund = await this.rzp.payments.refund(order.payment.paymentId, { amount: order.total * 100 });
      order.payment.refundId = refund.id;
      order.payment.status = 'refunded';
      status = 'refunded';
    }
    order.status = status;
    order.timeline.push({ status, note: opts.note ?? (opts.userId ? 'Cancelled by customer' : 'Cancelled by store') });
    return order.save();
  }
}
