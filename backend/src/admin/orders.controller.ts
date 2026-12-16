import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Response } from 'express';
import type { Model } from 'mongoose';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { AdminGuard, Perm } from '../common/guards.js';
import { ORDER_STATUSES } from '../common/models.js';
import { MailService } from '../common/mail.service.js';
import { SettingsService } from '../common/settings.service.js';
import { OrdersService } from '../orders/orders.service.js';

const FLOW = ['pending_payment', 'placed', 'packed', 'shipped', 'delivered'] as const;
const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES.filter((s) => !['cancelled', 'refunded'].includes(s)) as ['placed', 'packed', 'shipped', 'delivered']).optional(),
  carrier: z.string().optional(),
  trackingNumber: z.string().optional(),
  note: z.string().optional(),
});
const cancelSchema = z.object({ refund: z.boolean().default(false), note: z.string().optional() });

@Controller('admin/orders')
@UseGuards(AdminGuard)
@Perm('orders')
export class AdminOrdersController {
  constructor(
    @InjectModel('Order') private readonly orders: Model<any>,
    private readonly service: OrdersService,
    private readonly settings: SettingsService,
    private readonly mail: MailService,
  ) {}

  @Get()
  async list(@Query('status') status?: string, @Query('q') q?: string, @Query('from') from?: string, @Query('to') to?: string, @Query('page') page = '1') {
    const filter: Record<string, any> = {};
    if (status) filter.status = status;
    if (q) filter.$or = [{ number: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }, { 'address.phone': q }, { 'address.name': { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }];
    if (from || to) filter.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
    const [items, total] = await Promise.all([
      this.orders.find(filter).sort({ createdAt: -1 }).skip((Math.max(1, +page) - 1) * 50).limit(50).lean(),
      this.orders.countDocuments(filter),
    ]);
    return { items, total };
  }

  @Get(':id')
  async one(@Param('id') id: string) {
    const o = await this.orders.findById(id).lean();
    if (!o) throw new NotFoundException();
    return o;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body({ schema: statusSchema }) body: z.infer<typeof statusSchema>) {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundException();
    if (['cancelled', 'refunded'].includes(order.status)) throw new BadRequestException('Order is closed');
    const before = { status: order.status, carrier: order.tracking?.carrier, number: order.tracking?.number };
    if (body.status) {
      if (FLOW.indexOf(body.status) < FLOW.indexOf(order.status)) throw new BadRequestException('Cannot move an order backwards');
      if (order.status === 'pending_payment' && order.payment.status !== 'paid') {
        throw new BadRequestException('Payment has not been received yet');
      }
      order.status = body.status;
      order.timeline.push({ status: body.status, note: body.note });
    }
    if (body.carrier !== undefined) order.tracking.carrier = body.carrier;
    if (body.trackingNumber !== undefined) order.tracking.number = body.trackingNumber;
    const saved = await order.save();
    void this.mail.orderStatusChanged(saved, before); // customer is told about every stage change
    return saved;
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string, @Body({ schema: cancelSchema }) body: z.infer<typeof cancelSchema>) {
    return this.service.cancel(id, { refund: body.refund, note: body.note });
  }

  @Get(':id/invoice')
  async invoice(@Param('id') id: string, @Res() res: Response) {
    const o = await this.orders.findById(id).lean();
    if (!o) throw new NotFoundException();
    const store = await this.settings.get<any>('store');
    const gst = await this.settings.get<any>('gst');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="invoice-${o.number}.pdf"`);
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);
    doc.fontSize(20).text(store.name, { align: 'left' });
    doc.fontSize(9).fillColor('#555');
    [store.address, store.phone && `Phone: ${store.phone}`, gst.number && `GSTIN: ${gst.number}`].filter(Boolean).forEach((l) => doc.text(l));
    doc.moveDown().fillColor('#000').fontSize(14).text(`Invoice ${o.number}`);
    doc.fontSize(9).text(`Date: ${new Date(o.createdAt).toLocaleDateString('en-IN')}`);
    doc.moveDown(0.5).text(`Bill to: ${o.address.name}`);
    doc.text(`${o.address.line1}${o.address.line2 ? ', ' + o.address.line2 : ''}`);
    doc.text(`${o.address.city}, ${o.address.state} ${o.address.pincode}`);
    doc.text(`Phone: ${o.address.phone}`);
    doc.moveDown();
    const y0 = doc.y;
    doc.font('Helvetica-Bold').text('Item', 50, y0).text('Qty', 340, y0).text('Price', 390, y0).text('Amount', 470, y0);
    doc.font('Helvetica').moveTo(50, y0 + 14).lineTo(545, y0 + 14).stroke();
    let y = y0 + 22;
    for (const it of o.items) {
      doc.text(`${it.name} (${it.packLabel})`, 50, y, { width: 280 }).text(String(it.qty), 340, y).text(`Rs ${it.price}`, 390, y).text(`Rs ${it.price * it.qty}`, 470, y);
      y += 18;
    }
    y += 10;
    const line = (label: string, v: string, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').text(label, 390, y).text(v, 470, y);
      y += 16;
    };
    line('Subtotal', `Rs ${o.subtotal}`);
    if (o.discount) line(`Discount${o.coupon ? ` (${o.coupon})` : ''}`, `- Rs ${o.discount}`);
    line('Delivery', `Rs ${o.delivery}`);
    line('Total', `Rs ${o.total}`, true);
    doc.font('Helvetica').fontSize(8).fillColor('#555').text('Inclusive of all taxes.', 50, y + 10);
    doc.end();
  }
}
