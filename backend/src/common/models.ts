import { Schema } from 'mongoose';

const opts = { timestamps: true } as const;
const oid = (ref: string) => ({ type: Schema.Types.ObjectId, ref });

const Address = new Schema(
  { label: String, name: String, phone: String, phoneCode: { type: String, default: '+91' }, line1: String, line2: String, city: String, state: String, country: { type: String, default: 'India' }, pincode: String },
  { _id: true },
);

export const UserSchema = new Schema(
  {
    phone: { type: String, unique: true, sparse: true, index: true },
    name: String,
    email: { type: String, lowercase: true, index: true },
    avatar: String,
    emailVerified: { type: Boolean, default: false },
    emailCodeHash: { type: String, select: false },
    emailCodeExpires: Date,
    emailCodeAttempts: { type: Number, default: 0 },
    dob: String, // YYYY-MM-DD
    gender: { type: String, enum: ['female', 'male', 'other', ''] },
    altPhone: String,
    dosha: { type: String, enum: ['vata', 'pitta', 'kapha', 'unsure', ''] },
    healthConcerns: [String],
    allergies: String,
    emailUpdates: { type: Boolean, default: true },
    phoneVerified: { type: Boolean, default: true }, // sign-in is by OTP, so every phone is verified
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    passwordHash: { type: String, select: false },
    addresses: [Address],
    wishlist: [oid('Product')],
    active: { type: Boolean, default: true },
  },
  opts,
);

export const OtpSchema = new Schema({
  phone: { type: String, index: true },
  codeHash: String,
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 },
});

const Visual = {
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  image: String,
  order: { type: Number, default: 0 },
  visible: { type: Boolean, default: true },
};

export const CategorySchema = new Schema({ ...Visual, showInStrip: { type: Boolean, default: true } }, opts);
export const ConcernSchema = new Schema({ ...Visual, description: String }, opts);

const Pack = new Schema(
  { label: { type: String, required: true }, price: { type: Number, required: true, min: 0 }, mrp: { type: Number, min: 0 }, stock: { type: Number, default: 0, min: 0 }, sku: String },
  { _id: false },
);

export const ProductSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    sku: { type: String, unique: true, sparse: true },
    shortDescription: String,
    description: String,
    images: [String],
    category: oid('Category'),
    concerns: [oid('Concern')],
    doshas: [{ type: String, enum: ['vata', 'pitta', 'kapha'] }],
    packs: { type: [Pack], validate: (v: unknown[]) => v.length > 0 },
    minPrice: { type: Number, index: true },
    badge: String,
    benefits: [String],
    ingredients: [String],
    usage: String,
    dosage: String,
    precautions: String,
    visible: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
    bestSeller: { type: Boolean, default: false },
    demo: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  opts,
);
ProductSchema.index({ name: 'text', shortDescription: 'text', description: 'text' });

const OrderItem = new Schema(
  { product: oid('Product'), packLabel: String, name: String, image: String, price: Number, qty: Number },
  { _id: false },
);

export const ORDER_STATUSES = ['pending_payment', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'] as const;

export const OrderSchema = new Schema(
  {
    number: { type: String, unique: true },
    user: { ...oid('User'), index: true },
    items: [OrderItem],
    subtotal: Number,
    discount: { type: Number, default: 0 },
    delivery: { type: Number, default: 0 },
    total: Number,
    coupon: String,
    address: { name: String, phone: String, email: String, line1: String, line2: String, city: String, state: String, pincode: String },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending_payment', index: true },
    paymentMode: { type: String, default: 'cashfree' }, // validated on input; older orders may carry other values
    payment: { cashfreeOrderId: String, razorpayOrderId: String, paymentId: String, status: { type: String, default: 'unpaid' }, refundId: String },
    tracking: { carrier: String, number: String },
    timeline: [{ status: String, note: String, at: { type: Date, default: Date.now }, _id: false }],
  },
  opts,
);

export const CouponSchema = new Schema(
  {
    code: { type: String, unique: true, uppercase: true, required: true },
    type: { type: String, enum: ['percent', 'flat'], required: true },
    value: { type: Number, required: true },
    minOrder: { type: Number, default: 0 },
    maxDiscount: Number,
    expiresAt: Date,
    usageLimit: Number,
    used: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    forEmail: { type: String, lowercase: true, index: true }, // personal coupon: only this customer can use it
    appointment: String, // appointment ref it was issued for
  },
  opts,
);

export const ReviewSchema = new Schema(
  {
    product: { ...oid('Product'), index: true },
    user: oid('User'),
    name: String,
    avatar: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    text: String,
    images: [String],
    verified: { type: Boolean, default: true }, // written by a buyer of the product
    status: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending' },
  },
  opts,
);
ReviewSchema.index({ user: 1, product: 1 }, { unique: true, sparse: true });

export const BlogPostSchema = new Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    cover: String,
    excerpt: String,
    body: String,
    published: { type: Boolean, default: false },
    publishedAt: Date,
  },
  opts,
);

export const SettingSchema = new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }, opts);

export const StockMovementSchema = new Schema(
  { product: oid('Product'), packLabel: String, delta: Number, reason: String, note: String, by: oid('User') },
  opts,
);

export const AuditLogSchema = new Schema(
  { user: oid('User'), email: String, method: String, path: String, body: Schema.Types.Mixed, status: Number },
  opts,
);

export const PincodeGeoSchema = new Schema({ pin: { type: String, unique: true }, lat: Number, lon: Number, place: String }, opts);

export const ContactMessageSchema = new Schema(
  { name: String, email: { type: String, lowercase: true }, phone: String, message: String, status: { type: String, enum: ['new', 'replied', 'archived'], default: 'new', index: true }, note: String },
  opts,
);

export const SubscriberSchema = new Schema({ email: { type: String, unique: true, lowercase: true } }, opts);

export const DiseaseSchema = new Schema(
  { name: { type: String, required: true }, slug: { type: String, required: true, unique: true }, concern: oid('Concern'), image: String, summary: String, description: String, symptoms: [String], tips: [String], order: { type: Number, default: 0 }, visible: { type: Boolean, default: true } },
  opts,
);

export const DoctorSchema = new Schema(
  { name: { type: String, required: true }, title: String, experience: String, specialities: [String], bio: String, image: String, languages: [String], order: { type: Number, default: 0 }, visible: { type: Boolean, default: true } },
  opts,
);

export const AppointmentSchema = new Schema(
  {
    ref: { type: String, unique: true, index: true },
    user: oid('User'),
    doctor: oid('Doctor'),
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, required: true },
    age: Number,
    gender: String,
    mode: { type: String, default: 'phone' }, // validated on input (phone, video, clinic)
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    slot: { type: String, required: true },
    concern: String,
    notes: String,
    status: { type: String, enum: ['new', 'confirmed', 'completed', 'cancelled'], default: 'new', index: true },
    adminNote: String,
    meetingLink: String,
    closed: { type: Boolean, default: false, index: true }, // inquiry closed by admin
    closedAt: Date,
    coupon: String, // personal coupon issued for this patient
    /** Patient asks to move or cancel; admin approves or rejects. */
    request: { type: { type: String, enum: ['reschedule'] }, date: String, slot: String, reason: String, status: { type: String, enum: ['pending', 'approved', 'rejected'] }, at: Date, _id: false },
    timeline: [{ at: { type: Date, default: Date.now }, by: String, event: String, note: String, _id: false }],
  },
  opts,
);

/** First-party analytics: one row per page view or action. No IPs or cookies; `sid` is a random id kept in the visitor's browser. */
export const AnalyticsEventSchema = new Schema(
  {
    sid: { type: String, index: true },
    user: oid('User'),
    type: { type: String, enum: ['pageview', 'search', 'add_to_cart', 'chat_open', 'event'], index: true },
    path: String,
    name: String, // search term or event name
    referrer: String, // external host only
    device: String,
    browser: String,
    os: String,
    utm: String,
    meta: Schema.Types.Mixed,
    createdAt: { type: Date, default: Date.now, index: true, expires: 60 * 60 * 24 * 400 },
  },
  { versionKey: false },
);
AnalyticsEventSchema.index({ type: 1, createdAt: -1 });

/** Every question asked to the website chat assistant. */
export const ChatLogSchema = new Schema(
  {
    sid: { type: String, index: true },
    user: oid('User'),
    question: String,
    reply: String,
    topics: [String],
    productsShown: [String],
    answered: Boolean, // false when nothing in the catalogue matched
    medical: Boolean,
    createdAt: { type: Date, default: Date.now, index: true, expires: 60 * 60 * 24 * 400 },
  },
  { versionKey: false },
);

/** One row per AI call, so token use and cost can be reported exactly. */
export const AiUsageSchema = new Schema(
  {
    kind: { type: String, enum: ['customer_chat', 'admin_assistant'], index: true },
    model: String,
    user: oid('User'),
    promptTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 }, // includes thinking tokens, which are billed as output
    thinkingTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    costUsd: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now, index: true, expires: 60 * 60 * 24 * 400 },
  },
  { versionKey: false },
);

export const MODEL_DEFS = [
  { name: 'AiUsage', schema: AiUsageSchema },
  { name: 'AnalyticsEvent', schema: AnalyticsEventSchema },
  { name: 'ChatLog', schema: ChatLogSchema },
  { name: 'Disease', schema: DiseaseSchema },
  { name: 'Doctor', schema: DoctorSchema },
  { name: 'Appointment', schema: AppointmentSchema },
  { name: 'User', schema: UserSchema },
  { name: 'Otp', schema: OtpSchema },
  { name: 'Category', schema: CategorySchema },
  { name: 'Concern', schema: ConcernSchema },
  { name: 'Product', schema: ProductSchema },
  { name: 'Order', schema: OrderSchema },
  { name: 'Coupon', schema: CouponSchema },
  { name: 'Review', schema: ReviewSchema },
  { name: 'BlogPost', schema: BlogPostSchema },
  { name: 'Setting', schema: SettingSchema },
  { name: 'StockMovement', schema: StockMovementSchema },
  { name: 'AuditLog', schema: AuditLogSchema },
  { name: 'Subscriber', schema: SubscriberSchema },
  { name: 'ContactMessage', schema: ContactMessageSchema },
  { name: 'PincodeGeo', schema: PincodeGeoSchema },
];
