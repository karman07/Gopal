import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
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

  /** Called after the payment window closes or the customer returns: asks Cashfree whether it was paid. */
  @UseGuards(AuthGuard)
  @Post('orders/:id/verify-payment')
  @HttpCode(200)
  async verifyPayment(@Req() req: any, @Param('id') id: string) {
    const order = await this.orders.orders.findOne({ _id: id, user: req.user.sub });
    if (!order) throw new NotFoundException();
    return this.orders.syncPayment(order);
  }

  @UseGuards(AuthGuard)
  @Post('orders/:id/cancel')
  @HttpCode(200)
  cancel(@Req() req: any, @Param('id') id: string) {
    return this.orders.cancel(id, { userId: req.user.sub });
  }

  /** Cashfree webhook: checks the signature, then re-confirms with Cashfree before marking the order paid (idempotent). */
  @Post('payments/cashfree/webhook')
  @HttpCode(200)
  async webhook(@Req() req: any, @Body() body: any) {
    if (!req.rawBody || !this.orders.verifyWebhook(req.rawBody, req.headers['x-webhook-signature'] as string, req.headers['x-webhook-timestamp'] as string)) throw new UnauthorizedException();
    const cfOrderId = body?.data?.order?.order_id;
    if (body?.type === 'PAYMENT_SUCCESS_WEBHOOK' && cfOrderId) {
      const order = await this.orders.orders.findOne({ 'payment.cashfreeOrderId': cfOrderId });
      if (order) await this.orders.syncPayment(order);
    }
    return { ok: true };
  }
}
