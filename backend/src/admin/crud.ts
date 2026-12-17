import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { AdminGuard, Perm } from '../common/guards.js';
import { slugify } from '../common/security.js';

interface CrudOptions {
  path: string;
  model: string;
  perm: string;
  schema: z.ZodObject<any>;
  slugFrom?: string;
  sort?: Record<string, 1 | -1>;
  searchField?: string;
}

/** Builds a permission-guarded CRUD controller for simple collections. */
export function createCrud(o: CrudOptions) {
  const create = o.schema;
  const update = o.schema.partial();
  const withSlug = (b: any) => (o.slugFrom && !b.slug && b[o.slugFrom] ? { ...b, slug: slugify(b[o.slugFrom]) } : b);

  @Controller(`admin/${o.path}`)
  @UseGuards(AdminGuard)
  @Perm(o.perm)
  class Crud {
    constructor(@InjectModel(o.model) readonly model: Model<any>) {}

    @Get()
    async list(@Query('q') q?: string) {
      const filter = q && o.searchField ? { [o.searchField]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
      return this.model.find(filter).sort(o.sort ?? { createdAt: -1 }).limit(500).lean();
    }

    @Get(':id')
    async one(@Param('id') id: string) {
      const d = await this.model.findById(id).lean();
      if (!d) throw new NotFoundException();
      return d;
    }

    @Post()
    add(@Body({ schema: create }) body: any) {
      return this.model.create(withSlug(body));
    }

    @Patch(':id')
    async edit(@Param('id') id: string, @Body({ schema: update }) body: any) {
      const d = await this.model.findByIdAndUpdate(id, { $set: body }, { returnDocument: 'after', runValidators: true });
      if (!d) throw new NotFoundException();
      return d;
    }

    @Delete(':id')
    async remove(@Param('id') id: string) {
      const d = await this.model.findByIdAndDelete(id);
      if (!d) throw new NotFoundException();
      return { deleted: true };
    }
  }
  return Crud;
}

const visual = {
  name: z.string().min(1),
  slug: z.string().optional(),
  image: z.string().optional(),
  order: z.number().int().default(0),
  visible: z.boolean().default(true),
};

export const CategoriesController = createCrud({
  path: 'categories',
  model: 'Category',
  perm: 'categories',
  slugFrom: 'name',
  sort: { order: 1, name: 1 },
  schema: z.object({ ...visual, showInStrip: z.boolean().default(true) }),
});

export const ConcernsController = createCrud({
  path: 'concerns',
  model: 'Concern',
  perm: 'categories',
  slugFrom: 'name',
  sort: { order: 1, name: 1 },
  schema: z.object({ ...visual, description: z.string().optional() }),
});

export const CouponsController = createCrud({
  path: 'coupons',
  model: 'Coupon',
  perm: 'coupons',
  searchField: 'code',
  schema: z.object({
    code: z.string().min(3).max(24).transform((s) => s.toUpperCase()),
    type: z.enum(['percent', 'flat']),
    value: z.number().positive(),
    minOrder: z.number().min(0).default(0),
    maxDiscount: z.number().positive().optional(),
    expiresAt: z.coerce.date().optional(),
    usageLimit: z.number().int().positive().optional(),
    active: z.boolean().default(true),
  }),
});

export const BlogController = createCrud({
  path: 'blog',
  model: 'BlogPost',
  perm: 'blog',
  slugFrom: 'title',
  searchField: 'title',
  schema: z.object({
    title: z.string().min(1),
    slug: z.string().optional(),
    cover: z.string().optional(),
    excerpt: z.string().optional(),
    body: z.string().default(''),
    published: z.boolean().default(false),
    publishedAt: z.coerce.date().optional(),
  }),
});

export const DiseasesController = createCrud({
  path: 'diseases',
  model: 'Disease',
  perm: 'categories',
  slugFrom: 'name',
  sort: { name: 1 },
  searchField: 'name',
  schema: z.object({
    name: z.string().min(1),
    slug: z.string().optional(),
    concern: z.string().optional(),
    image: z.string().optional(),
    summary: z.string().optional(),
    description: z.string().optional(),
    symptoms: z.array(z.string()).default([]),
    tips: z.array(z.string()).default([]),
    order: z.number().int().default(0),
    visible: z.boolean().default(true),
  }),
});

export const DoctorsController = createCrud({
  path: 'doctors',
  model: 'Doctor',
  perm: 'appointments',
  sort: { order: 1, name: 1 },
  searchField: 'name',
  schema: z.object({
    name: z.string().min(1),
    title: z.string().optional(),
    experience: z.string().optional(),
    specialities: z.array(z.string()).default([]),
    languages: z.array(z.string()).default([]),
    bio: z.string().optional(),
    image: z.string().optional(),
    order: z.number().int().default(0),
    visible: z.boolean().default(true),
  }),
});
