import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { AdminGuard, Perm } from '../common/guards.js';
import { slugify } from '../common/security.js';

const pack = z.object({ label: z.string().min(1), price: z.number().min(0), mrp: z.number().min(0).optional(), stock: z.number().int().min(0).default(0), sku: z.string().optional() });
const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().optional(),
  sku: z.string().optional(),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  images: z.array(z.string()).default([]),
  category: z.string().optional(),
  concerns: z.array(z.string()).default([]),
  doshas: z.array(z.enum(['vata', 'pitta', 'kapha'])).default([]),
  packs: z.array(pack).min(1),
  badge: z.string().optional(),
  benefits: z.array(z.string()).default([]),
  ingredients: z.array(z.string()).default([]),
  usage: z.string().optional(),
  dosage: z.string().optional(),
  precautions: z.string().optional(),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
});
const productUpdate = productSchema.partial();
const adjust = z.object({ productId: z.string(), packLabel: z.string(), delta: z.number().int().refine((n) => n !== 0), reason: z.string().default('manual'), note: z.string().optional() });

const withDerived = (b: any) => ({ ...b, ...(b.packs && { minPrice: Math.min(...b.packs.map((p: any) => p.price)) }) });

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminProductsController {
  constructor(
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('StockMovement') private readonly movements: Model<any>,
  ) {}

  @Perm('products')
  @Get('products')
  list(@Query('q') q?: string, @Query('page') page = '1') {
    const filter = q ? { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
    return this.products.find(filter).populate('category', 'name').sort({ createdAt: -1 }).skip((Math.max(1, +page) - 1) * 50).limit(50).lean();
  }

  @Perm('products')
  @Get('products/:id')
  async one(@Param('id') id: string) {
    const p = await this.products.findById(id).lean();
    if (!p) throw new NotFoundException();
    return p;
  }

  @Perm('products')
  @Post('products')
  create(@Body({ schema: productSchema }) body: z.infer<typeof productSchema>) {
    return this.products.create(withDerived({ ...body, slug: body.slug || slugify(body.name) }));
  }

  @Perm('products')
  @Patch('products/:id')
  async update(@Param('id') id: string, @Body({ schema: productUpdate }) body: z.infer<typeof productUpdate>) {
    const p = await this.products.findByIdAndUpdate(id, { $set: withDerived(body) }, { returnDocument: 'after', runValidators: true });
    if (!p) throw new NotFoundException();
    return p;
  }

  @Perm('products')
  @Delete('products/:id')
  async remove(@Param('id') id: string) {
    const p = await this.products.findByIdAndDelete(id);
    if (!p) throw new NotFoundException();
    return { deleted: true };
  }

  // ---- Inventory ----
  @Perm('inventory')
  @Get('inventory')
  async inventory(@Query('low') low?: string) {
    const threshold = Math.max(0, Number(process.env.LOW_STOCK_THRESHOLD ?? 5));
    const rows = await this.products.find({}).select('name slug images packs visible').lean();
    const flat = rows.flatMap((p: any) => p.packs.map((k: any) => ({ productId: p._id, name: p.name, image: p.images?.[0], packLabel: k.label, sku: k.sku, stock: k.stock, low: k.stock <= threshold })));
    return { threshold, items: low === 'true' ? flat.filter((r) => r.low) : flat };
  }

  @Perm('inventory')
  @Post('inventory/adjust')
  async adjustStock(@Req() req: any, @Body({ schema: adjust }) body: z.infer<typeof adjust>) {
    const res = await this.products.updateOne(
      { _id: body.productId, packs: { $elemMatch: { label: body.packLabel, ...(body.delta < 0 && { stock: { $gte: -body.delta } }) } } },
      { $inc: { 'packs.$[p].stock': body.delta } },
      { arrayFilters: [{ 'p.label': body.packLabel }] },
    );
    if (res.modifiedCount !== 1) throw new BadRequestException('Cannot adjust: pack not found or stock would go negative');
    await this.movements.create({ product: body.productId, packLabel: body.packLabel, delta: body.delta, reason: body.reason, note: body.note, by: req.user.sub });
    return { ok: true };
  }

  @Perm('inventory')
  @Get('inventory/movements')
  movementsList() {
    return this.movements.find({}).populate('product', 'name').sort({ createdAt: -1 }).limit(200).lean();
  }
}
