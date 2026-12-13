/**
 * Demo content so every screen has something real-looking. Safe to re-run (skips what exists).
 * All names, phones, licences and addresses below are FICTIONAL placeholders: replace them in Admin before going live.
 *   pnpm --filter backend exec tsx src/seed-demo.ts
 */
import './env.js';
import mongoose from 'mongoose';
import { BlogPostSchema, OrderSchema, ProductSchema, ReviewSchema, SettingSchema, UserSchema, CouponSchema } from './common/models.js';

await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal');
const User = mongoose.model('User', UserSchema);
const Product = mongoose.model('Product', ProductSchema);
const Order = mongoose.model('Order', OrderSchema);
const Review = mongoose.model('Review', ReviewSchema);
const Blog = mongoose.model('BlogPost', BlogPostSchema);
const Setting = mongoose.model('Setting', SettingSchema);
const Coupon = mongoose.model('Coupon', CouponSchema);

const g = (n: string) => `/generated/${n}.webp`;
const setSetting = async (key: string, patch: Record<string, unknown>) => {
  const cur = ((await Setting.findOne({ key }).lean())?.value ?? {}) as Record<string, unknown>;
  await Setting.updateOne({ key }, { $set: { value: { ...cur, ...patch } } }, { upsert: true });
};

// ---------- storefront settings ----------
await setSetting('store', {
  name: 'Gopal Ayurvedic Center',
  address: '14, Herbal Lane, Chandni Chowk, New Delhi 110006',
  phone: '+91 98765 43210',
  whatsapp: '919876543210',
  email: 'hello@gopal-ayurveda.example',
  timings: 'Mon to Sat, 10:00 am to 7:00 pm',
});
await setSetting('licences', { ayush: 'AYUSH/DEMO/2024/0001', gmp: 'GMP/DEMO/0001', fssai: '10000000000000' });
await setSetting('gst', { number: '07AAAAA0000A1Z5', ratePercent: 5 });
await setSetting('socials', { instagram: 'https://instagram.com/gopal.ayurveda', facebook: 'https://facebook.com/gopal.ayurveda', youtube: 'https://youtube.com/@gopal.ayurveda' });

await setSetting('homepage', {
  slides: [
    { image: g('hero-1'), eyebrow: 'Gopal Ayurvedic Center', title: 'Rooted in nature', text: 'Herbs sourced from growers who follow traditional, seasonal harvesting.', ctaLabel: 'Our story', ctaHref: '/about' },
    { image: g('hero-2'), eyebrow: 'Classical formulations', title: 'Prepared with patience', text: 'Ground, steeped and prepared by classical methods, in small batches.', ctaLabel: 'Shop the collection', ctaHref: '/products' },
    { image: g('hero-3'), eyebrow: 'Made for daily rituals', title: 'Delivered with care', text: 'Glass bottles, protective packaging and tracked delivery across India.', ctaLabel: 'Explore oils', ctaHref: '/products?category=oils' },
  ],
  journey: [
    { title: 'Farm', text: 'Herbs are sourced from growers who follow traditional, seasonal harvesting.', image: g('journey-1') },
    { title: 'Clean', text: 'Each batch is sorted, washed and dried by hand, away from harsh processing.', image: g('journey-2') },
    { title: 'Prepare', text: 'Ground, steeped and prepared by classical methods, in small batches.', image: g('journey-3') },
    { title: 'Pack', text: 'Sealed in glass and tin to protect freshness until it reaches you.', image: g('journey-4') },
  ],
  why: [
    { title: 'Classical formulations', text: 'Rooted in texts practitioners have relied on for generations.', icon: 'leaf' },
    { title: 'Small-batch preparation', text: 'Made in limited runs so every jar stays fresh.', icon: 'flask' },
    { title: 'Quality checked', text: 'Every batch is checked before it is packed and shipped.', icon: 'shield' },
    { title: 'Delivered with care', text: 'Protective packaging and tracked delivery across India.', icon: 'truck' },
  ],
  doshas: [
    { name: 'Vata', element: 'Air & Space', text: 'Light, dry and quick. Traditionally balanced with warmth, oil and routine.', image: g('dosha-vata') },
    { name: 'Pitta', element: 'Fire & Water', text: 'Sharp, warm and focused. Traditionally balanced with cooling, soothing foods.', image: g('dosha-pitta') },
    { name: 'Kapha', element: 'Earth & Water', text: 'Steady, heavy and calm. Traditionally balanced with lightness and movement.', image: g('dosha-kapha') },
  ],
  stats: [
    { value: 3, suffix: '', label: 'Doshas guide our range' },
    { value: 6, suffix: '', label: 'Wellness concerns covered' },
    { value: 4, suffix: '', label: 'Steps from farm to bottle' },
    { value: 100, suffix: '%', label: 'Plant-based ingredients' },
  ],
  story: {
    image: g('story-1'),
    text: 'Gopal Ayurvedic Center prepares classical Ayurvedic products with patience: sourced thoughtfully, made in small batches and packed with care. No shortcuts, no noise.',
    buttonLabel: 'Read our story',
    buttonHref: '/about',
  },
});

// ---------- coupons ----------
for (const c of [
  { code: 'FESTIVE15', type: 'percent', value: 15, minOrder: 999, maxDiscount: 300 },
  { code: 'FLAT100', type: 'flat', value: 100, minOrder: 799 },
]) if (!(await Coupon.exists({ code: c.code }))) await Coupon.create(c as any);

// ---------- blog ----------
const posts = [
  ['Five morning rituals from the Ayurvedic tradition', 'blog-1', 'Simple, gentle habits that traditional practitioners suggest for the start of the day.', ['In Ayurveda the morning is considered a time of lightness and clarity. Many households begin with a glass of warm water, a few minutes of stillness and an unhurried wash.', 'Tongue scraping, oil massage (abhyanga) and a light breakfast suited to your season are other classical habits. None of these are a treatment; they are a routine, traditionally followed to feel balanced.', 'Start with one habit for a week and see how it fits into your day.']],
  ['Oil massage, the slow way: abhyanga at home', 'blog-2', 'A short guide to warming oil and making a self-massage part of your week.', ['Abhyanga is the traditional practice of massaging the body with warm oil. Sesame oil is often used in cooler months, coconut oil in warmer ones.', 'Warm the oil gently, apply with long strokes on limbs and circles on joints, and rest for ten minutes before a warm shower.', 'If you have sensitive skin, test a small patch first, and speak with a qualified practitioner if you are unsure.']],
  ['Eating with the seasons: a kitchen guide', 'blog-3', 'Why Ayurveda pairs spices and ingredients with the time of year.', ['Seasonal eating is a cornerstone of Ayurvedic thinking: lighter, bitter and astringent tastes in spring, cooling foods in summer, grounding and warm meals in winter.', 'Turmeric, ginger, cumin and fennel are everyday kitchen staples traditionally used to support healthy digestion.', 'Keep it simple: fresh, cooked-at-home food and regular meal times.']],
  ['A calmer evening: winding down the traditional way', 'blog-4', 'Small evening habits, from herbal tea to a head-oil ritual.', ['Evenings are traditionally the time to slow down. Dim the lights, step away from screens and keep dinner early and light.', 'A cup of chamomile or tulsi tea and a gentle head massage with brahmi oil are classic additions to a restful routine.', 'Consistency matters more than perfection.']],
] as const;
for (const [i, [title, cover, excerpt, body]] of posts.entries()) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (await Blog.exists({ slug })) continue;
  await Blog.create({ title, slug, cover: g(cover), excerpt, body: body.join('\n\n'), published: true, publishedAt: new Date(Date.now() - (i + 1) * 6 * 864e5) });
}

// ---------- customers (with profile photos + addresses) ----------
const people = [
  ['Aarav Sharma', '9811100001', 'aarav.sharma@example.com', 'avatar-2', ['B-12, Green Park', 'New Delhi', 'Delhi', '110016']],
  ['Meera Iyer', '9811100002', 'meera.iyer@example.com', 'avatar-1', ['22, Lakeview Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038']],
  ['Rohan Gupta', '9811100003', 'rohan.gupta@example.com', 'avatar-4', ['5, Civil Lines', 'Jaipur', 'Rajasthan', '302006']],
  ['Isha Verma', '9811100004', 'isha.verma@example.com', 'avatar-5', ['301, Sunrise Apartments, Andheri West', 'Mumbai', 'Maharashtra', '400053']],
  ['Kavita Nair', '9811100005', 'kavita.nair@example.com', 'avatar-3', ['Flat 4B, Palm Grove, Kakkanad', 'Kochi', 'Kerala', '682030']],
  ['Harish Menon', '9811100006', 'harish.menon@example.com', 'avatar-6', ['18, Gandhi Nagar', 'Chennai', 'Tamil Nadu', '600020']],
] as const;
const customers: any[] = [];
for (const [name, phone, email, avatar, [line1, city, state, pincode]] of people) {
  const doc = {
    name, email, avatar: g(avatar), phoneVerified: true, role: 'customer',
    addresses: [{ label: 'Home', name, phone, phoneCode: '+91', line1, city, state, country: 'India', pincode }],
  };
  customers.push(await User.findOneAndUpdate({ phone }, { $set: doc, $setOnInsert: { phone } }, { upsert: true, returnDocument: 'after' }));
}
// every existing customer: verified, and a sample address if none
const anyone = await User.find({ role: 'customer', 'addresses.0': { $exists: false } });
for (const u of anyone) {
  await User.updateOne({ _id: u._id }, { $set: { phoneVerified: true, addresses: [{ label: 'Home', name: u.name ?? 'Customer', phone: u.phone ?? '9999999999', phoneCode: '+91', line1: '221B, Sample Street, Karol Bagh', city: 'New Delhi', state: 'Delhi', country: 'India', pincode: '110005' }] } });
}
await User.updateMany({}, { $set: { phoneVerified: true } });

// ---------- orders (last ~45 days) ----------
if (!(await Order.exists({ number: /^GP-D/ }))) {
  const products = await Product.find({ visible: true }).lean();
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const mix = ['delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'shipped', 'shipped', 'packed', 'placed', 'cancelled', 'refunded'] as const;
  for (let i = 0; i < 46; i++) {
    const u = customers[i % customers.length];
    const a = u.addresses[0];
    const items = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => {
      const p: any = pick(products);
      const pack = pick(p.packs) as any;
      return { product: p._id, name: p.name, packLabel: pack.label, image: p.images?.[0], price: pack.price, qty: 1 + Math.floor(rnd() * 2) };
    });
    const subtotal = items.reduce((n, it) => n + it.price * it.qty, 0);
    const delivery = subtotal >= 999 ? 0 : 60;
    const status = pick(mix);
    const at = new Date(Date.now() - Math.floor(rnd() * 44 * 864e5) - Math.floor(rnd() * 864e5));
    await Order.create({
      number: `GP-D${1001 + i}`, user: u._id, items, subtotal, discount: 0, delivery, total: subtotal + delivery,
      address: { name: a.name, phone: a.phone, email: u.email, line1: a.line1, city: a.city, state: a.state, pincode: a.pincode },
      status, paymentMode: 'whatsapp', payment: { status: ['placed', 'cancelled'].includes(status) ? 'unpaid' : 'paid' },
      tracking: ['shipped', 'delivered'].includes(status) ? { carrier: 'Demo Courier', number: `DC${900000 + i}` } : undefined,
      timeline: [{ status: 'placed', at }, ...(status !== 'placed' ? [{ status, at: new Date(at.getTime() + 36e5 * 20) }] : [])],
      createdAt: at, updatedAt: at,
    });
  }
}

// ---------- reviews ----------
if (!(await Review.exists({ name: 'Aarav Sharma' }))) {
  const products = await Product.find({}).lean();
  const texts = [
    ['Lovely quality and the packaging was beautiful. Part of my evening routine now.', 5],
    ['Fresh aroma, nicely packed. Delivery took three days.', 5],
    ['Good value for the quantity. Will order the larger pack next time.', 4],
    ['Simple, honest product. My family likes it.', 5],
    ['Texture is fine and smell is natural. Happy with it.', 4],
  ] as const;
  let k = 0;
  for (const p of products) {
    for (let j = 0; j < 2; j++) {
      const c = customers[(k + j) % customers.length];
      const [text, rating] = texts[(k + j) % texts.length];
      await Review.create({ product: p._id, user: c._id, name: c.name, rating, text, status: 'approved' });
    }
    const rs = await Review.find({ product: p._id, status: 'approved' }).lean();
    await Product.updateOne({ _id: p._id }, { $set: { ratingCount: rs.length, ratingAvg: rs.reduce((n, r: any) => n + r.rating, 0) / Math.max(1, rs.length) } });
    k += 2;
  }
}

console.log('Demo content ready.');
await mongoose.disconnect();
