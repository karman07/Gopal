import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { AuthGuard } from '../common/guards.js';
import { PricingService } from '../common/pricing.service.js';
import { MailService } from '../common/mail.service.js';
import { SettingsService } from '../common/settings.service.js';

const listQuery = z.object({
  category: z.string().optional(),
  concern: z.string().optional(),
  dosha: z.string().max(40).optional(), // comma-separated: vata,pitta
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  inStock: z.enum(['true', 'false']).optional(),
  q: z.string().max(80).optional(),
  featured: z.enum(['true']).optional(),
  bestSeller: z.enum(['true']).optional(),
  sort: z.enum(['new', 'price_asc', 'price_desc', 'name']).default('new'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
});

const reviewImage = z.string().regex(/^\/uploads\/review-[\w-]+\.webp$/);
const reviewSchema = z.object({ productId: z.string(), rating: z.number().int().min(1).max(5), text: z.string().max(1000).optional(), name: z.string().max(60).optional(), images: z.array(reviewImage).max(4).default([]) });
const reviewEdit = z.object({ rating: z.number().int().min(1).max(5), text: z.string().max(1000).optional(), images: z.array(reviewImage).max(4).default([]) });
/** Orders that count as a purchase: anything placed and not cancelled, refunded or unpaid. */
const NOT_BOUGHT = ['cancelled', 'refunded', 'pending_payment'];
const quoteSchema = z.object({
  items: z.array(z.object({ productId: z.string(), packLabel: z.string(), qty: z.number().int().min(1).max(20) })).min(1),
  pincode: z.string().regex(/^\d{6}$/).optional(),
  couponCode: z.string().optional(),
});
const contactSchema = z.object({ name: z.string().min(1).max(80), email: z.email(), phone: z.string().max(20).optional(), message: z.string().min(5).max(2000) });
const newsletterSchema = z.object({ email: z.email() });

const readMins = (t?: string) => Math.max(1, Math.round((t ?? '').split(/\s+/).filter(Boolean).length / 200));
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const productCard = '-description -usage -dosage -precautions -benefits -ingredients -demo -sku';

@Controller()
export class StoreController {
  constructor(
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('Category') private readonly categories: Model<any>,
    @InjectModel('Concern') private readonly concerns: Model<any>,
    @InjectModel('Review') private readonly reviews: Model<any>,
    @InjectModel('Order') private readonly orders: Model<any>,
    @InjectModel('BlogPost') private readonly blog: Model<any>,
    @InjectModel('Subscriber') private readonly subscribers: Model<any>,
    @InjectModel('ContactMessage') private readonly messages: Model<any>,
    private readonly settings: SettingsService,
    private readonly mail: MailService,
    private readonly pricing: PricingService,
  ) {}

  @Get('settings/public')
  publicSettings() {
    return this.settings.publicSettings();
  }

  @Get('categories')
  listCategories() {
    return this.categories.find({ visible: true }).sort({ order: 1, name: 1 }).lean();
  }

  @Get('concerns')
  listConcerns() {
    return this.concerns.find({ visible: true }).sort({ order: 1, name: 1 }).lean();
  }

  @Get('products')
  async list(@Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    const filter: Record<string, any> = { visible: true };
    // category / concern / dosha accept comma-separated lists (multi-select): matches ANY of them
    const list = (v?: string) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 20) : []);
    const cats = list(q.category);
    if (cats.length) {
      const found = await this.categories.find({ slug: { $in: cats } }).select('_id').lean();
      filter.category = { $in: found.map((c: any) => c._id) };
    }
    const cons = list(q.concern);
    if (cons.length) {
      const found = await this.concerns.find({ slug: { $in: cons } }).select('_id').lean();
      filter.concerns = { $in: found.map((c: any) => c._id) };
    }
    const doshas = list(q.dosha).filter((d) => ['vata', 'pitta', 'kapha'].includes(d));
    if (doshas.length) filter.doshas = { $in: doshas };
    if (q.minPrice != null || q.maxPrice != null) {
      filter.minPrice = {
        ...(q.minPrice != null && { $gte: q.minPrice }),
        ...(q.maxPrice != null && { $lte: q.maxPrice }),
      };
    }
    if (q.inStock === 'true') filter['packs.stock'] = { $gt: 0 };
    if (q.featured) filter.featured = true;
    if (q.bestSeller) filter.bestSeller = true;
    // every search word must appear in the name, description, benefits or ingredients
    const words = (q.q ?? '').split(/\s+/).filter(Boolean).slice(0, 6);
    if (words.length) {
      filter.$and = words.map((w) => {
        const re = { $regex: escapeRegex(w), $options: 'i' };
        return { $or: [{ name: re }, { shortDescription: re }, { benefits: re }, { ingredients: re }, { badge: re }] };
      });
    }

    const sort: Record<string, 1 | -1> =
      q.sort === 'price_asc' ? { minPrice: 1 } : q.sort === 'price_desc' ? { minPrice: -1 } : q.sort === 'name' ? { name: 1 } : { createdAt: -1 };

    const [items, total] = await Promise.all([
      this.products.find(filter).select(productCard).populate('category', 'name slug').sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      this.products.countDocuments(filter),
    ]);
    return { items, total, page: q.page, pages: Math.ceil(total / q.limit) };
  }

  @Get('products/:slug')
  async one(@Param('slug') slug: string) {
    const p = await this.products.findOne({ slug, visible: true }).select('-demo').populate('category', 'name slug').populate('concerns', 'name slug').lean();
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  @Get('products/:slug/reviews')
  async productReviews(@Param('slug') slug: string) {
    const p = await this.products.findOne({ slug }).select('_id').lean();
    if (!p) throw new NotFoundException();
    return this.reviews.find({ product: p._id, status: 'approved' }).sort({ createdAt: -1 }).limit(50).select('name rating text images verified createdAt').lean();
  }

  private bought(userId: string, productId: string) {
    return this.orders.exists({ user: userId, status: { $nin: NOT_BOUGHT }, 'items.product': productId });
  }

  /** Keeps the product's average rating in step with its approved reviews. */
  private async recalc(productId: unknown) {
    const agg = await this.reviews.aggregate([{ $match: { product: productId, status: 'approved' } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
    await this.products.updateOne({ _id: productId }, { $set: { ratingAvg: Math.round((agg[0]?.avg ?? 0) * 10) / 10, ratingCount: agg[0]?.n ?? 0 } });
  }

  /** Can this user review the product, and have they already? */
  @UseGuards(AuthGuard)
  @Get('products/:slug/review-status')
  async reviewStatus(@Req() req: any, @Param('slug') slug: string) {
    const p = await this.products.findOne({ slug }).select('_id').lean();
    if (!p) throw new NotFoundException();
    const [bought, mine] = await Promise.all([this.bought(req.user.sub, String(p._id)), this.reviews.findOne({ product: p._id, user: req.user.sub }).select('rating text images status').lean()]);
    return { canReview: !!bought, mine };
  }

  /** Review photo: signed-in users only, re-encoded to WebP (max 1200px). */
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @Post('reviews/images')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 6 * 1024 * 1024 } }))
  async reviewImage(@UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined) {
    if (!file) throw new BadRequestException('No file');
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) throw new BadRequestException('Only JPEG, PNG, WebP or AVIF images');
    const dir = join(process.cwd(), 'uploads');
    await mkdir(dir, { recursive: true });
    const name = `review-${randomUUID()}.webp`;
    await writeFile(join(dir, name), await sharp(file.buffer).rotate().resize(1200, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer());
    return { url: `/uploads/${name}` };
  }

  /** Only a customer who bought the product can review it, once. */
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @Post('reviews')
  async addReview(@Req() req: any, @Body({ schema: reviewSchema }) body: z.infer<typeof reviewSchema>) {
    const exists = await this.products.exists({ _id: body.productId });
    if (!exists) throw new NotFoundException('Product not found');
    if (!(await this.bought(req.user.sub, body.productId))) throw new ForbiddenException('Only customers who bought this product can review it');
    if (await this.reviews.exists({ product: body.productId, user: req.user.sub })) throw new BadRequestException('You have already reviewed this product. Edit your review instead.');
    await this.reviews.create({ product: body.productId, user: req.user.sub, name: body.name ?? 'Customer', rating: body.rating, text: body.text, images: body.images, verified: true, status: 'pending' });
    return { received: true, note: 'Thank you! Your review will appear once approved.' };
  }

  /** Edit your own review. It goes back for approval, and the product rating is recalculated. */
  @UseGuards(AuthGuard)
  @Patch('reviews/:id')
  async editReview(@Req() req: any, @Param('id') id: string, @Body({ schema: reviewEdit }) body: z.infer<typeof reviewEdit>) {
    const r: any = await this.reviews.findById(id);
    if (!r || String(r.user) !== req.user.sub) throw new NotFoundException('Review not found');
    if (!(await this.bought(req.user.sub, String(r.product)))) throw new ForbiddenException('Only customers who bought this product can review it');
    Object.assign(r, { rating: body.rating, text: body.text, images: body.images, status: 'pending' });
    await r.save();
    await this.recalc(r.product);
    return { received: true, note: 'Your review was updated and will appear once approved.' };
  }

  @UseGuards(AuthGuard)
  @Delete('reviews/:id')
  async deleteReview(@Req() req: any, @Param('id') id: string) {
    const r: any = await this.reviews.findOneAndDelete({ _id: id, user: req.user.sub });
    if (!r) throw new NotFoundException('Review not found');
    await this.recalc(r.product);
    return { deleted: true };
  }

  @Get('reviews/featured')
  featuredReviews() {
    return this.reviews.find({ status: 'approved', rating: { $gte: 4 }, text: { $exists: true, $ne: '' } }).sort({ createdAt: -1 }).limit(6).populate('product', 'name slug').populate('user', 'avatar').select('name avatar rating text product user').lean();
  }

  @Get('blog')
  async listBlog() {
    const posts = await this.blog.find({ published: true }).sort({ publishedAt: -1 }).limit(50).lean();
    return posts.map(({ body, ...p }: any) => ({ ...p, readMins: readMins(body) })); // list stays light: no body
  }

  @Get('blog/:slug')
  async blogPost(@Param('slug') slug: string) {
    const post = await this.blog.findOne({ slug, published: true }).lean();
    if (!post) throw new NotFoundException();
    return { ...post, readMins: readMins((post as any).body) };
  }

  @Throttle({ default: { limit: 3, ttl: 60 * 1000 } })
  @Post('contact')
  @HttpCode(200)
  async contact(@Body({ schema: contactSchema }) body: z.infer<typeof contactSchema>) {
    await this.messages.create({ name: body.name, email: body.email, phone: body.phone, message: body.message }); // kept in the admin panel as well as emailed
    await this.mail.contactMessage(body);
    return { sent: true };
  }

  @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
  @Post('newsletter')
  @HttpCode(200)
  async subscribe(@Body({ schema: newsletterSchema }) body: z.infer<typeof newsletterSchema>) {
    await this.subscribers.updateOne({ email: body.email.toLowerCase() }, { $setOnInsert: { email: body.email.toLowerCase() } }, { upsert: true });
    return { subscribed: true };
  }

  /** Cart totals, coupon and delivery, priced on the server. */
  @Post('cart/quote')
  @HttpCode(200)
  async quote(@Body({ schema: quoteSchema }) body: z.infer<typeof quoteSchema>) {
    try {
      const r = await this.pricing.price(body.items.map((i) => ({ ...i })), { pincode: body.pincode ?? '', couponCode: body.couponCode });
      return { subtotal: r.subtotal, discount: r.discount, delivery: r.delivery, distanceKm: r.distanceKm, total: r.total };
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }
  }
}
