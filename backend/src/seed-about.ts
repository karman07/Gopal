import './env.js';
import mongoose from 'mongoose';
import { BlogPostSchema, ReviewSchema, SettingSchema, UserSchema } from './common/models.js';

// Idempotent demo content: About page, policy text and testimonial photos. All names and numbers are fictional.
await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal');
const Setting = mongoose.model('Setting', SettingSchema);
const Review = mongoose.model('Review', ReviewSchema);
const User = mongoose.model('User', UserSchema);
const g = (n: string) => `/generated/${n}.webp`;
const setSetting = async (key: string, patch: Record<string, unknown>) => {
  const cur = ((await Setting.findOne({ key }).lean())?.value ?? {}) as Record<string, unknown>;
  await Setting.updateOne({ key }, { $set: { value: { ...cur, ...patch } } }, { upsert: true });
};

await setSetting('about', {
  eyebrow: 'Our story',
  title: 'Ayurveda, made the slow way',
  text: 'Gopal Ayurvedic Center prepares classical Ayurvedic products with patience: herbs sourced thoughtfully, made in small batches and packed with care.',
  heroImage: g('about-hero'),
  sections: [
    { layout: 'image-right', eyebrow: 'The beginning', title: 'Rooted in tradition', text: 'Ayurveda looks at the whole person: the body, the season and the daily routine. Our range follows that thinking, with simple formulations and honest ingredient lists.\n\nWhat began as a small family dispensary in Chandni Chowk still guides how we work today: know the herb, know the grower, and never rush the preparation.', image: g('about-1'), buttonLabel: 'Explore the range', buttonHref: '/products' },
    { layout: 'image-left', eyebrow: 'The workshop', title: 'Prepared by hand, in small batches', text: 'Herbs are cleaned, dried and ground in small lots so that every jar is fresh. Oils are slow-cooked in copper vessels following classical methods, and each batch is noted by date and lot number.', image: g('about-2') },
    { layout: 'image-right', eyebrow: 'Packing & delivery', title: 'Packed with care', text: 'Amber glass for oils, sealed pouches for powders and recyclable outer boxes. Orders leave our workshop within one to two working days and are tracked until they reach you.', image: g('about-3') },
    { layout: 'image-left', eyebrow: 'Quality', title: 'Checked before it ships', text: 'Every lot is checked for aroma, texture and cleanliness before it is packed. We keep our licences and batch records open to inspection.', image: g('about-4'), buttonLabel: 'Get in touch', buttonHref: '/contact' },
  ],
  values: [
    { icon: 'leaf', title: 'Honest ingredients', text: 'Short, readable ingredient lists. No fillers, no artificial colour.' },
    { icon: 'flask', title: 'Classical methods', text: 'Formulations prepared in the traditional way, in small batches.' },
    { icon: 'shield', title: 'Responsible claims', text: 'We use the language of tradition and never claim to diagnose, treat or cure.' },
    { icon: 'truck', title: 'Careful delivery', text: 'Protective packaging and tracked delivery across India.' },
  ],
  team: [
    { image: g('team-1'), name: 'Vaidya Mohan Lal', role: 'Founder & Ayurvedic physician' },
    { image: g('team-2'), name: 'Sunita Rao', role: 'Head of sourcing' },
    { image: g('team-3'), name: 'Ankit Verma', role: 'Production & quality' },
  ],
  ctaTitle: 'Begin your own ritual',
  ctaText: 'Browse the collection or take the short dosha quiz to find a place to start.',
  ctaLabel: 'Shop Ayurveda',
  ctaHref: '/products',
});

const policies = {
  terms: `## 1. About these terms
These Terms & Conditions apply to your use of this website and to every order you place with Gopal Ayurvedic Center ("we", "us"). By browsing or ordering you agree to them. [Demo text: have it reviewed by a lawyer before launch.]

## 2. Products and information
- Product descriptions follow the language of traditional Ayurveda and are for general knowledge only.
- Nothing on this site is medical advice. Our products are not intended to diagnose, treat, cure or prevent any disease.
- Please consult a qualified practitioner before use if you are pregnant, nursing, on medication or have a medical condition.

## 3. Prices and payment
- All prices are in Indian Rupees (INR) and include applicable taxes unless stated.
- Delivery charges, if any, are shown at checkout before you confirm your order.
- We may change prices or withdraw products at any time; an order is accepted only when we confirm it by email.

## 4. Orders
We may cancel an order if an item is out of stock, a price was listed incorrectly or we cannot verify the details you provided. In that case any amount paid is refunded in full.

## 5. Your account
You sign in with your mobile number. You are responsible for activity on your account and for keeping your details accurate.

## 6. Intellectual property
Text, photographs and the Gopal logo on this site belong to us and may not be copied without permission.

## 7. Limitation of liability
To the extent permitted by law, we are not liable for indirect losses arising from the use of this website or our products. Nothing limits your statutory consumer rights.

## 8. Governing law
These terms are governed by the laws of India. Disputes are subject to the courts of Delhi.

## 9. Contact
Questions about these terms? Write to us using the details on the Contact page.`,
  privacy: `## What we collect
- Your mobile number, name and email.
- Delivery addresses you save.
- Order history and, if you add one, your profile photo.

## How we use it
We use your details only to run your account, deliver and confirm orders (including order emails), and answer your questions. We do not sell your data.

## Who sees it
- Our delivery partners receive your name, address and phone number to deliver your parcel.
- Payments are handled by Razorpay; we never see or store your card details.
- Order emails are sent through our email provider, Resend.

## Your choices
You can edit your details on the Profile page, or ask us to delete your account and data by contacting us.

## Cookies
We use only the storage needed to keep you signed in and remember your cart.`,
  shipping: `## Where we deliver
We deliver across India. Enter your pincode at checkout to see the delivery charge.

## Charges
Delivery is free on orders above the free-shipping amount shown in the top bar; below that, a flat charge applies.

## Dispatch and delivery times
- Orders are dispatched within 1–2 working days.
- Metro cities usually receive parcels in 2–4 days, other locations in 4–7 days.
- You will receive tracking details by email once your order ships.

## Delays
Weather, festivals and courier issues can cause delays. If your parcel is late, contact us and we will chase it.`,
  refund: `## Damaged or wrong items
If your order arrives damaged or incorrect, contact us within 48 hours of delivery with clear photos. We will arrange a replacement or refund.

## What cannot be returned
Opened consumable products cannot be returned unless they arrive damaged or incorrect.

## How refunds are paid
Approved refunds go back to the original payment method within 5–7 working days. For orders confirmed by email, we will agree the refund method with you.`,
  cancellation: `## Before shipping
You can cancel an order from My Orders, or by contacting us, until it has been shipped. Any payment is refunded to the original payment method.

## After shipping
Orders that have already shipped cannot be cancelled. If you no longer want the parcel, refuse delivery and contact us.

## Cancelled by us
If an item is unavailable we will cancel that order and refund you in full.`,
};
await setSetting('policies', policies);

// testimonial photos: give each review its author's avatar
const users = await User.find({ role: 'customer', avatar: { $exists: true, $ne: '' } }).lean();
let n = 0;
for (const r of await Review.find({}).lean()) {
  const u: any = users.find((x: any) => String(x._id) === String(r.user)) ?? users[n++ % Math.max(1, users.length)];
  if (u?.avatar && !(r as any).avatar) await Review.updateOne({ _id: r._id }, { $set: { avatar: u.avatar } });
}

// ---------- blog: fuller demo articles ----------
const BlogPost = mongoose.model('BlogPost', BlogPostSchema);
const posts: Record<string, { excerpt: string; body: string }> = {
  'five-morning-rituals-from-the-ayurvedic-tradition': {
    excerpt: 'Simple, unhurried habits that traditional Ayurveda recommends for the start of the day.',
    body: `Ayurveda treats the morning as the most important part of the day. It is when routine is easiest to set and when the body is said to be most receptive. None of these rituals need special equipment.

## 1. Wake before the day gets busy
Traditional texts suggest rising around sunrise. Even thirty minutes earlier than usual gives you quiet time before messages and meetings begin.

## 2. Warm water first
A glass of warm water is a common first drink. It is gentle, costs nothing and replaces the habit of reaching for the phone.

## 3. Clean the tongue and rinse the mouth
Tongue scraping is one of the oldest Ayurvedic routines. A copper or steel scraper takes less than a minute.

## 4. A few minutes of movement
Stretching or a short walk wakes the body without strain. Choose what feels easy, not what feels like a workout.

## 5. A simple breakfast, eaten sitting down
Eat something warm and light at a regular time, and give it your attention.

- Keep portions modest.
- Prefer freshly prepared food.
- Sit down, without screens.

## A note on expectations
These are traditional practices shared for general interest. They are not medical advice and are not intended to diagnose, treat or cure any condition.`,
  },
  'oil-massage-the-slow-way-abhyanga-at-home': {
    excerpt: 'A short guide to warming oil and making self-massage a calm part of your week.',
    body: `Abhyanga is the traditional practice of massaging the body with warm oil. It is simple to do at home and takes about fifteen minutes.

## What you need
- A small bowl of oil suited to your season and preference (sesame is the classic choice).
- A towel you do not mind staining.
- Fifteen quiet minutes, ideally before a bath.

## How to do it
Warm the oil by standing the bowl in hot water for a few minutes. Apply a little at a time, starting at the feet and moving upward.

- Use long strokes on the limbs and circles on the joints.
- Use gentle, steady pressure. It should feel pleasant, never painful.
- Spend a little extra time on the feet and scalp.

## After the massage
Leave the oil on for ten to fifteen minutes, then bathe in warm water. Wash the towel separately, as oil can stain.

## Good to know
Do a patch test first if you have sensitive skin, and avoid massage over broken skin. If you are pregnant or have a medical condition, check with your practitioner. This article is general information, not medical advice.`,
  },
  'eating-with-the-seasons-a-kitchen-guide': {
    excerpt: 'How traditional Ayurvedic cooking changes with the weather, and what to keep in your pantry.',
    body: `Ayurveda pays close attention to the seasons. As the weather changes, so does the kind of food that traditional cooks favour.

## Summer: cooling and light
Think cucumber, mint, coriander, fennel and plenty of water. Meals are lighter and spices are gentler.

## Monsoon: warm and freshly cooked
Damp weather calls for warm soups, ginger and cumin. Many households avoid raw salads and leftovers at this time.

## Winter: warming and nourishing
Ghee, sesame, dates, and spices such as cinnamon and black pepper appear more often.

## A pantry to start with
- Cumin, coriander and fennel seeds
- Turmeric and dry ginger
- Good ghee and cold-pressed oils
- A few dried herbs for infusions

## Keep it practical
You do not need to follow every rule. Pick one change this season, such as a warm drink after meals, and see how it fits your routine. This is general information and not medical advice.`,
  },
  'a-calmer-evening-winding-down-the-traditional-way': {
    excerpt: 'Gentle evening habits, from light dinners to oiling the feet, to help the day end quietly.',
    body: `A good evening starts well before bedtime. Traditional Ayurveda suggests a slow ending to the day.

## Eat early and light
A warm, simple dinner a few hours before sleep leaves the evening free for rest.

## Dim the lights
Lower the lighting and put screens away an hour before bed. A quiet room is half the ritual.

## Oil the feet
Rubbing a little warm oil on the soles of the feet is a classic, soothing practice. Wipe off excess so the sheets stay clean.

## A warm, caffeine-free drink
Many people enjoy a cup of warm milk with a pinch of nutmeg, or a herbal infusion such as tulsi.

- Keep the drink warm, not hot.
- Skip sugar if you can.

## Be patient
Habits take a few weeks to settle. These notes are traditional practices shared for general interest and are not medical advice.`,
  },
};
for (const [slug, v] of Object.entries(posts)) await BlogPost.updateOne({ slug }, { $set: v });

console.log('About, policies and testimonial photos ready.');
await mongoose.disconnect();
