import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Put, Query, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectModel } from '@nestjs/mongoose';
import type { Response } from 'express';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Model } from 'mongoose';
import sharp from 'sharp';
import { z } from 'zod';
import { AdminGuard, Perm } from '../common/guards.js';
import { encrypt, hashPassword } from '../common/security.js';
import { DEFAULTS, SettingsService } from '../common/settings.service.js';

export const UPLOAD_DIR = join(process.cwd(), 'uploads');

const REVENUE_EXCLUDE = ['cancelled', 'refunded', 'pending_payment'];
const day = (d: Date) => d.toISOString().slice(0, 10);

const reviewStatus = z.object({ status: z.enum(['pending', 'approved', 'hidden']) });
const secretSchema = z.object({ apiKey: z.string().min(10) });

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminMiscController {
  constructor(
    @InjectModel('Order') private readonly orders: Model<any>,
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('User') private readonly users: Model<any>,
    @InjectModel('Review') private readonly reviews: Model<any>,
    @InjectModel('AuditLog') private readonly audit: Model<any>,
    @InjectModel('Subscriber') private readonly subscribers: Model<any>,
    @InjectModel('ContactMessage') private readonly messages: Model<any>,
    private readonly settings: SettingsService,
  ) {}

  // ---- Dashboard ----
  @Perm('dashboard')
  @Get('dashboard')
  async dashboard() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const since = new Date(Date.now() - 13 * 864e5);
    since.setHours(0, 0, 0, 0);
    const threshold = Math.max(0, Number(process.env.LOW_STOCK_THRESHOLD ?? 5));
    const d30 = new Date(Date.now() - 30 * 864e5);
    const d60 = new Date(Date.now() - 60 * 864e5);
    const [today, perDay, top, products, pending, statusAgg, recent, customers, cur30, prev30] = await Promise.all([
      this.orders.aggregate([{ $match: { createdAt: { $gte: start }, status: { $nin: REVENUE_EXCLUDE } } }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
      this.orders.aggregate([
        { $match: { createdAt: { $gte: since }, status: { $nin: REVENUE_EXCLUDE } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      ]),
      this.orders.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 864e5) }, status: { $nin: REVENUE_EXCLUDE } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.product', name: { $first: '$items.name' }, qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
        { $sort: { qty: -1 } },
        { $limit: 5 },
      ]),
      this.products.find({}).select('name packs').lean(),
      this.orders.countDocuments({ status: 'placed' }),
      this.orders.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.orders.find({}).sort({ createdAt: -1 }).limit(6).select('number address.name total status createdAt').lean(),
      this.users.countDocuments({ role: 'customer' }),
      this.orders.aggregate([{ $match: { createdAt: { $gte: d30 }, status: { $nin: REVENUE_EXCLUDE } } }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
      this.orders.aggregate([{ $match: { createdAt: { $gte: d60, $lt: d30 }, status: { $nin: REVENUE_EXCLUDE } } }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
    ]);
    const lowStock = products.flatMap((p: any) => p.packs.filter((k: any) => k.stock <= threshold).map((k: any) => ({ productId: p._id, name: p.name, packLabel: k.label, stock: k.stock })));
    const map = new Map(perDay.map((r: any) => [r._id, r]));
    const chart = Array.from({ length: 14 }, (_, i) => {
      const d = day(new Date(since.getTime() + i * 864e5));
      return { date: d, revenue: map.get(d)?.revenue ?? 0, orders: map.get(d)?.orders ?? 0 };
    });
    return {
      today: today[0] ?? { orders: 0, revenue: 0 },
      toPack: pending,
      lowStock,
      topProducts: top,
      chart,
      statusCounts: Object.fromEntries(statusAgg.map((r: any) => [r._id, r.count])),
      recent,
      customers,
      last30: cur30[0] ?? { orders: 0, revenue: 0 },
      prev30: prev30[0] ?? { orders: 0, revenue: 0 },
    };
  }

  // ---- Reports ----
  @Perm('reports')
  @Get('reports/sales')
  async sales(@Query('from') from?: string, @Query('to') to?: string, @Query('format') format?: string, @Res({ passthrough: true }) res?: Response) {
    const match: any = { status: { $nin: REVENUE_EXCLUDE } };
    if (from || to) match.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
    const [byDay, byProduct] = await Promise.all([
      this.orders.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }, { $sort: { _id: 1 } }]),
      this.orders.aggregate([{ $match: match }, { $unwind: '$items' }, { $group: { _id: { name: '$items.name', pack: '$items.packLabel' }, qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } }, { $sort: { revenue: -1 } }]),
    ]);
    if (format === 'csv') {
      const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
      // guard against spreadsheet formula injection from product names
      const safe = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);
      const rows = ['section,key,orders_or_qty,revenue', ...byDay.map((r: any) => ['day', r._id, r.orders, r.revenue].map(esc).join(',')), ...byProduct.map((r: any) => ['product', safe(`${r._id.name} (${r._id.pack})`), r.qty, r.revenue].map(esc).join(','))];
      res?.setHeader('Content-Type', 'text/csv');
      res?.setHeader('Content-Disposition', 'attachment; filename="sales-report.csv"');
      return rows.join('\n');
    }
    return { byDay: byDay.map((r: any) => ({ date: r._id, orders: r.orders, revenue: r.revenue })), byProduct: byProduct.map((r: any) => ({ name: r._id.name, pack: r._id.pack, qty: r.qty, revenue: r.revenue })) };
  }

  // ---- Customers ----
  @Perm('customers')
  @Get('customers')
  async customers(@Query('q') q?: string) {
    const filter: any = { role: 'customer' };
    if (q) filter.$or = [{ phone: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') } }, { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }];
    const users = await this.users.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    const stats = await this.orders.aggregate([{ $match: { user: { $in: users.map((u: any) => u._id) }, status: { $nin: REVENUE_EXCLUDE } } }, { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$total' } } }]);
    const m = new Map(stats.map((s: any) => [String(s._id), s]));
    return users.map((u: any) => ({ ...u, orders: m.get(String(u._id))?.orders ?? 0, spent: m.get(String(u._id))?.spent ?? 0 }));
  }

  @Perm('customers')
  @Get('customers/:id')
  async customer(@Param('id') id: string) {
    const [user, orders] = await Promise.all([this.users.findById(id).lean(), this.orders.find({ user: id }).sort({ createdAt: -1 }).lean()]);
    return { user, orders };
  }

  @Perm('customers')
  @Get('subscribers')
  subs() {
    return this.subscribers.find({}).sort({ createdAt: -1 }).limit(1000).lean();
  }

  // ---- Contact messages ----
  @Perm('customers')
  @Get('messages')
  listMessages(@Query('status') status?: string) {
    return this.messages.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(200).lean();
  }

  @Perm('customers')
  @Patch('messages/:id')
  async updateMessage(@Param('id') id: string, @Body({ schema: z.object({ status: z.enum(['new', 'replied', 'archived']).optional(), note: z.string().max(1000).optional() }) }) body: { status?: string; note?: string }) {
    return this.messages.findByIdAndUpdate(id, { $set: body }, { returnDocument: 'after' }).lean();
  }

  // ---- Reviews ----
  @Perm('reviews')
  @Get('reviews')
  listReviews(@Query('status') status?: string) {
    return this.reviews.find(status ? { status } : {}).populate('product', 'name').sort({ createdAt: -1 }).limit(200).lean();
  }

  @Perm('reviews')
  @Patch('reviews/:id')
  async moderate(@Param('id') id: string, @Body({ schema: reviewStatus }) body: z.infer<typeof reviewStatus>) {
    const r = await this.reviews.findByIdAndUpdate(id, { $set: { status: body.status } }, { returnDocument: 'after' });
    if (r) {
      const agg = await this.reviews.aggregate([{ $match: { product: r.product, status: 'approved' } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
      await this.products.updateOne({ _id: r.product }, { $set: { ratingAvg: Math.round((agg[0]?.avg ?? 0) * 10) / 10, ratingCount: agg[0]?.n ?? 0 } });
    }
    return r;
  }

  @Perm('reviews')
  @Delete('reviews/:id')
  async delReview(@Param('id') id: string) {
    await this.reviews.findByIdAndDelete(id);
    return { deleted: true };
  }

  // ---- Settings ----
  @Perm('settings')
  @Get('settings')
  async allSettings() {
    const out: Record<string, any> = {};
    for (const k of Object.keys(DEFAULTS)) out[k] = await this.settings.get(k);
    const secrets = await this.settings.get<any>('secrets');
    out.chatAssistant = { geminiKeySet: !!secrets.gemini }; // the key itself is never returned
    return out;
  }

  @Perm('settings')
  @Put('settings/:key')
  async putSetting(@Param('key') key: string, @Body() body: Record<string, any>) {
    if (!(key in DEFAULTS)) throw new BadRequestException('Unknown settings group');
    await this.settings.set(key, body);
    return this.settings.get(key);
  }

  /** "Website Chat Assistant (Gemini key)": stored AES-256-GCM encrypted, write-only. */
  @Perm('settings')
  @Put('settings/secrets/gemini')
  async setGemini(@Body({ schema: secretSchema }) body: z.infer<typeof secretSchema>) {
    const current = await this.settings.get<any>('secrets');
    await this.settings.set('secrets', { ...current, gemini: encrypt(body.apiKey) });
    return { geminiKeySet: true };
  }

  @Perm('settings')
  @Delete('settings/secrets/gemini')
  async clearGemini() {
    const current = await this.settings.get<any>('secrets');
    delete current.gemini;
    await this.settings.set('secrets', current);
    return { geminiKeySet: false };
  }

  // ---- Audit log ----
  @Perm('audit')
  @Get('audit')
  auditLog(@Query('page') page = '1') {
    return this.audit.find({}).sort({ createdAt: -1 }).skip((Math.max(1, +page) - 1) * 100).limit(100).lean();
  }

  // ---- Image upload (compressed to WebP) ----
  @Post('uploads')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 8 * 1024 * 1024 } }))
  async upload(@UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined, @Req() _req: any) {
    if (!file) throw new BadRequestException('No file');
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) throw new BadRequestException('Only JPEG, PNG, WebP or AVIF images');
    await mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${randomUUID()}.webp`;
    const buf = await sharp(file.buffer).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    await writeFile(join(UPLOAD_DIR, name), buf);
    return { url: `/uploads/${name}` };
  }
}
