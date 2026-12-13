import { BadRequestException, Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AuthGuard } from '../common/guards.js';
import { OrdersService } from './orders.service.js';

const checkout = z.object({
  items: z.array(z.object({ productId: z.string(), packLabel: z.string(), qty: z.number().int().min(1).max(20) })).min(1).max(40),
  couponCode: z.string().optional(),
  address: z.object({
    name: z.string().min(2).max(80),
    phone: z.string().regex(/^[6-9]\d{9}$/),
    email: z.email(),
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    pincode: z.string().regex(/^\d{6}$/),
  }),
});
const verify = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('orders')
  create(@Req() req: any, @Body({ schema: checkout }) body: z.infer<typeof checkout>) {
    return this.orders.create(req.user.sub, body);
  }

  @UseGuards(AuthGuard)
  @Get('orders/mine')
  mine(@Req() req: any) {
    return this.orders.orders.find({ user: req.user.sub }).sort({ createdAt: -1 }).limit(100).lean();
  }

  @UseGuards(AuthGuard)
  @Get('orders/:id')
  async one(@Req() req: any, @Param('id') id: string) {
    const o = await this.orders.orders.findOne({ _id: id, user: req.user.sub }).lean();
    if (!o) throw new NotFoundException();
    return o;
  }

  @UseGuards(AuthGuard)
  @Post('orders/:id/verify-payment')
  @HttpCode(200)
  async verifyPayment(@Req() req: any, @Param('id') id: string, @Body({ schema: verify }) body: z.infer<typeof verify>) {
    const order = await this.orders.orders.findOne({ _id: id, user: req.user.sub }).lean();
    if (!order || order.payment?.razorpayOrderId !== body.razorpay_order_id) throw new NotFoundException();
    if (!this.orders.verifySignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      throw new BadRequestException('Payment signature mismatch');
    }
    return this.orders.markPaid(body.razorpay_order_id, body.razorpay_payment_id);
  }

  @UseGuards(AuthGuard)
  @Post('orders/:id/cancel')
  @HttpCode(200)
  cancel(@Req() req: any, @Param('id') id: string) {
    return this.orders.cancel(id, { userId: req.user.sub });
  }

  /** Razorpay webhook: verifies the HMAC of the raw body, then marks the order paid (idempotent). */
  @Post('payments/razorpay/webhook')
  @HttpCode(200)
  async webhook(@Req() req: any, @Body() body: any) {
    const sig = req.headers['x-razorpay-signature'] as string;
    if (!req.rawBody || !sig || !this.orders.verifyWebhook(req.rawBody, sig)) throw new UnauthorizedException();
    const payment = body?.payload?.payment?.entity;
    if ((body.event === 'payment.captured' || body.event === 'order.paid') && payment?.order_id) {
      await this.orders.markPaid(payment.order_id, payment.id);
    }
    return { ok: true };
  }
}
