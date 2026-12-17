import './env.js';
import mongoose from 'mongoose';
import { AuditLogSchema, CategorySchema, ConcernSchema, CouponSchema, ProductSchema, UserSchema } from './common/models.js';
import { hashPassword, slugify } from './common/security.js';

await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal');
const User = mongoose.model('User', UserSchema);
const Category = mongoose.model('Category', CategorySchema);
const Concern = mongoose.model('Concern', ConcernSchema);
const Product = mongoose.model('Product', ProductSchema);
const Coupon = mongoose.model('Coupon', CouponSchema);
mongoose.model('AuditLog', AuditLogSchema);

// Admin from .env (created once; never overwrites an existing password)
const email = (process.env.ADMIN_EMAIL ?? '').toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env (run setup:env)');
if (!(await User.exists({ email, role: 'admin' }))) {
  await User.create({ email, name: 'Admin', role: 'admin', passwordHash: await hashPassword(password) });
  console.log('Admin user created.');
}

const cats = ['Churna', 'Oils', 'Tablets', 'Syrups', 'Raw Herbs', 'Daily Care'];
const concerns = [
  ['Digestion', 'Traditionally used to support healthy digestion.'],
  ['Immunity', 'Everyday herbs for seasonal wellbeing.'],
  ['Stress & Sleep', 'Calming botanicals for restful evenings.'],
  ['Skin & Hair', 'Classic oils and powders for daily care.'],
  ['Joints & Mobility', 'Warming oils, traditionally used for comfort.'],
  ["Women's Wellness", 'Gentle support through every season.'],
];
const catDocs: Record<string, any> = {};
for (const [i, name] of cats.entries()) {
  catDocs[name] = await Category.findOneAndUpdate({ slug: slugify(name) }, { $setOnInsert: { name, slug: slugify(name), order: i } }, { upsert: true, returnDocument: 'after' });
}
const conDocs: Record<string, any> = {};
for (const [i, [name, description]] of concerns.entries()) {
  const slug = slugify(name === 'Stress & Sleep' ? 'stress-sleep' : name);
  conDocs[name] = await Concern.findOneAndUpdate({ slug }, { $setOnInsert: { name, slug, description, order: i } }, { upsert: true, returnDocument: 'after' });
}

// DEMO catalogue so the shop is not empty. Delete or edit these in the admin panel.
const packs = (base: number) =>
  [['50g', 1], ['100g', 1.8], ['200g', 3.3]].map(([label, m]) => ({ label, price: Math.round(base * (m as number)), mrp: Math.round(base * (m as number) * 1.15), stock: 40, sku: undefined }));
const demo = [
  ['Triphala Churna', 'Churna', ['Digestion'], ['vata', 'pitta', 'kapha'], 180, 'Traditionally used to support healthy digestion.', ['Amalaki', 'Bibhitaki', 'Haritaki']],
  ['Ashwagandha Churna', 'Churna', ['Stress & Sleep', 'Immunity'], ['vata', 'kapha'], 260, 'Traditionally used to support calm and everyday vitality.', ['Ashwagandha root']],
  ['Brahmi Oil', 'Oils', ['Stress & Sleep', 'Skin & Hair'], ['pitta', 'vata'], 320, 'A cooling head oil, traditionally used for a calm evening routine.', ['Brahmi', 'Sesame oil']],
  ['Bhringraj Hair Oil', 'Oils', ['Skin & Hair'], ['pitta', 'vata'], 340, 'Traditionally used to support healthy-looking hair and scalp.', ['Bhringraj', 'Coconut oil']],
  ['Giloy Tablets', 'Tablets', ['Immunity'], ['vata', 'pitta', 'kapha'], 220, 'Traditionally used to support everyday immunity.', ['Giloy stem']],
  ['Dashmool Oil', 'Oils', ['Joints & Mobility'], ['vata'], 380, 'A warming oil, traditionally used for massage and comfort.', ['Dashmool herbs', 'Sesame oil']],
  ['Shatavari Churna', 'Churna', ["Women's Wellness"], ['pitta', 'vata'], 290, "Traditionally used to support women's wellness.", ['Shatavari root']],
  ['Tulsi Herb', 'Raw Herbs', ['Immunity'], ['vata', 'kapha'], 150, 'Dried holy basil leaves, traditionally used in herbal infusions.', ['Tulsi leaf']],
] as const;
for (const [i, [name, cat, cons, doshas, base, short, ingredients]] of demo.entries()) {
  const slug = slugify(name);
  if (await Product.exists({ slug })) continue;
  await Product.create({
    name, slug, sku: `DEMO-${String(i + 1).padStart(3, '0')}`, demo: true,
    shortDescription: short,
    description: `${short} Prepared in small batches by classical methods.`,
    category: catDocs[cat]._id, concerns: cons.map((c) => conDocs[c]._id), doshas: [...doshas],
    packs: packs(base), minPrice: Math.round(base),
    benefits: [short], ingredients: [...ingredients],
    usage: 'Use as directed by a qualified Ayurvedic practitioner.',
    dosage: 'As advised by your practitioner.',
    precautions: 'Consult a qualified practitioner if pregnant, nursing, or on medication.',
    bestSeller: i < 4, featured: i % 2 === 0, badge: i === 0 ? 'Bestseller' : undefined,
  });
}
if (!(await Coupon.exists({ code: 'WELCOME10' }))) await Coupon.create({ code: 'WELCOME10', type: 'percent', value: 10, minOrder: 499, maxDiscount: 150 });

console.log('Seed complete.');
await mongoose.disconnect();
