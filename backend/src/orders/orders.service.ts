import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Model } from 'mongoose';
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
  }

  /** Cashfree is the only payment method: there is no cash on delivery. */
  get cashfreeEnabled() {
    return !!(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);
  }

  /** CASHFREE_ENV=sandbox|production; if unset, a key containing "_prod_" means production. */
  get cashfreeMode(): 'production' | 'sandbox' {
    const e = (process.env.CASHFREE_ENV ?? '').toLowerCase();
    if (e === 'production' || e === 'sandbox') return e;
    return (process.env.CASHFREE_SECRET_KEY ?? '').includes('_prod_') ? 'production' : 'sandbox';
  }

  private async cf<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const base = this.cashfreeMode === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
    const res = await fetch(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'x-client-id': process.env.CASHFREE_APP_ID!, 'x-client-secret': process.env.CASHFREE_SECRET_KEY!, 'x-api-version': '2023-08-01', 'Content-Type': 'application/json' },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) throw new BadRequestException(json?.message ?? `Payment gateway error (${res.status})`);
    return json as T;
  }

  async create(userId: string, input: CheckoutInput) {
    if (!this.cashfreeEnabled) throw new ServiceUnavailableException('Online payment is not available right now. Please try again shortly.');
    const buyer: any = input.couponCode ? await this.users.findById(userId).select('email').lean() : null;
    const priced = await this.pricing.price(input.items, { pincode: input.address.pincode, couponCode: input.couponCode, email: buyer?.email ?? '' });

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
      paymentMode: 'cashfree',
      status: 'pending_payment',
      timeline: [{ status: 'pending_payment', note: 'Awaiting payment' }],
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

    try {
      const session = await this.cf<{ payment_session_id: string }>('/orders', {
        method: 'POST',
        body: {
          order_id: order.number,
          order_amount: order.total,
          order_currency: 'INR',
          customer_details: { customer_id: String(userId), customer_name: input.address.name, customer_email: input.address.email, customer_phone: input.address.phone },
          order_meta: { return_url: `${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/order-success/${order._id}` },
          order_note: `Gopal Ayurvedic Center ${order.number}`,
        },
      });
      order.payment.cashfreeOrderId = order.number;
      await order.save();
      return { order, payment: { sessionId: session.payment_session_id, mode: this.cashfreeMode } };
    } catch (e) {
      // could not start the payment: release the stock and the coupon so nothing is left hanging
      await this.cancel(String(order._id), { note: 'Payment could not be started' }).catch(() => undefined);
      if (priced.coupon) await this.coupons.updateOne({ _id: priced.coupon._id }, { $inc: { used: -1 } });
      throw e;
    }
  }

  /** Asks Cashfree for the truth about an order and marks it paid when (and only when) they say PAID for the full amount. */
  async syncPayment(order: any) {
    if (order.payment?.status === 'paid' || order.paymentMode !== 'cashfree' || !order.payment?.cashfreeOrderId) return order;
    const remote = await this.cf<any>(`/orders/${encodeURIComponent(order.payment.cashfreeOrderId)}`);
    if (remote.order_status !== 'PAID' || Number(remote.order_amount) !== Number(order.total)) return order;
    const pays = await this.cf<any[]>(`/orders/${encodeURIComponent(order.payment.cashfreeOrderId)}/payments`).catch(() => []);
    const ok = pays.find((p) => p.payment_status === 'SUCCESS');
    return this.markPaid(order.payment.cashfreeOrderId, String(ok?.cf_payment_id ?? 'cashfree'));
  }

  /** Webhook authenticity: base64(HMAC-SHA256(timestamp + rawBody, secret)). */
  verifyWebhook(rawBody: Buffer, signature: string, timestamp: string) {
    const secret = process.env.CASHFREE_SECRET_KEY;
    if (!secret || !signature || !timestamp) return false;
    return this.safeEqual(createHmac('sha256', secret).update(timestamp + rawBody.toString('utf8')).digest('base64'), signature);
  }

  private safeEqual(a: string, b: string) {
    const x = Buffer.from(a);
    const y = Buffer.from(b ?? '');
    return x.length === y.length && timingSafeEqual(x, y);
  }

  async markPaid(cashfreeOrderId: string, paymentId: string) {
    const order = await this.orders.findOne({ 'payment.cashfreeOrderId': cashfreeOrderId });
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
      if (!this.cashfreeEnabled || !order.payment.cashfreeOrderId) throw new BadRequestException('Refund is not possible: Cashfree is not configured');
      const refundId = `RF-${order.number}`;
      await this.cf(`/orders/${encodeURIComponent(order.payment.cashfreeOrderId)}/refunds`, { method: 'POST', body: { refund_amount: order.total, refund_id: refundId, refund_note: opts.note ?? 'Order cancelled' } });
      order.payment.refundId = refundId;
      order.payment.status = 'refunded';
      status = 'refunded';
    }
    order.status = status;
    order.timeline.push({ status, note: opts.note ?? (opts.userId ? 'Cancelled by customer' : 'Cancelled by store') });
    const saved = await order.save();
    void this.mail.orderStatusChanged(saved, { status: 'placed' });
    return saved;
  }
}
