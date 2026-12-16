import { BadRequestException, Body, Controller, Get, HttpCode, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { AiUsageService, DEFAULT_PRICES, chatModel } from '../common/ai-usage.service.js';
import { AdminGuard, Perm } from '../common/guards.js';
import { decrypt } from '../common/security.js';
import { MailService } from '../common/mail.service.js';
import { SettingsService } from '../common/settings.service.js';

const aiSettingsSchema = z.object({ chatPerHour: z.number().int().min(0).max(1000), chatPerDay: z.number().int().min(0).max(10000), usdToInr: z.number().min(1).max(1000), model: z.string().max(60).optional(), input: z.number().min(0).max(1000).optional(), output: z.number().min(0).max(1000).optional() });
const ADMIN_PANEL = [
  { page: 'Dashboard', does: 'Sales, orders and customers at a glance' },
  { page: 'Orders', does: 'Change order status, add tracking, cancel or refund; customers are emailed on each change' },
  { page: 'Appointments', does: 'Confirm, add the meeting link, approve or reject reschedule requests, close, issue a personal coupon, view history' },
  { page: 'Products, Categories, Concerns, Diseases, Blog, Doctors, Homepage', does: 'Edit what the storefront shows' },
  { page: 'Inventory', does: 'Stock levels and stock movements' },
  { page: 'Customers', does: 'Customer list and details' },
  { page: 'Messages', does: 'Contact-form messages from visitors, with a Reply button' },
  { page: 'Reviews', does: 'Approve or hide product reviews' },
  { page: 'Coupons', does: 'Create and manage discount codes' },
  { page: 'Reports', does: 'Sales and order reports' },
  { page: 'Analytics', does: 'Website traffic, chat questions, AI usage and cost, and this assistant' },
  { page: 'Settings', does: 'Store details, delivery charges, policies, AI limits and keys, admin notification email' },
  { page: 'Audit log', does: 'Who changed what in the admin panel' },
];
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|curl|wget|python|axios/i;
const eventSchema = z.object({
  sid: z.string().min(8).max(64),
  type: z.enum(['pageview', 'search', 'add_to_cart', 'chat_open', 'event']),
  path: z.string().max(300).optional(),
  name: z.string().max(120).optional(),
  referrer: z.string().max(200).optional(),
  utm: z.string().max(100).optional(),
  meta: z.record(z.string(), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

function parseUa(ua: string) {
  const device = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|android|iphone/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad|ios/i.test(ua) ? 'iOS' : /windows/i.test(ua) ? 'Windows' : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  return { device, browser, os };
}

@Controller()
export class AnalyticsController {
  constructor(
    @InjectModel('AnalyticsEvent') private readonly events: Model<any>,
    private readonly jwt: JwtService,
  ) {}

  /** Receives page views and actions from the storefront. Always answers 204-style so it never slows the page. */
  @Throttle({ default: { limit: 120, ttl: 60 * 1000 } })
  @Post('track')
  @HttpCode(200)
  async track(@Body({ schema: eventSchema }) b: z.infer<typeof eventSchema>, @Req() req: any) {
    const ua: string = req.headers?.['user-agent'] ?? '';
    if (!ua || BOT.test(ua)) return { ok: true };
    let user: string | undefined;
    const h: string = req.headers?.authorization ?? '';
    if (h.startsWith('Bearer ')) user = await this.jwt.verifyAsync(h.slice(7)).then((p: any) => p.sub).catch(() => undefined);
    await this.events.create({ ...b, user, ...parseUa(ua) }).catch(() => undefined);
    return { ok: true };
  }
}

const day = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
const STOPWORDS = new Set('the and for with that this what you your have are can how which from about some any please need want looking give show best good have has not but they them their there was were will would should could very just also into onto out our all one two get got more most much many tell kya hai hain mere mujhe ko ka ki ke se me mein aur ya hota hoti karta karti chahiye batao bataye'.split(' '));

@Controller('admin/analytics')
@UseGuards(AdminGuard)
@Perm('reports')
export class AdminAnalyticsController {
  constructor(
    @InjectModel('AnalyticsEvent') private readonly events: Model<any>,
    @InjectModel('ChatLog') private readonly chats: Model<any>,
    @InjectModel('Order') private readonly orders: Model<any>,
    @InjectModel('Appointment') private readonly appts: Model<any>,
    @InjectModel('User') private readonly users: Model<any>,
    @InjectModel('Product') private readonly products: Model<any>,
    @InjectModel('Review') private readonly reviews: Model<any>,
    @InjectModel('Coupon') private readonly coupons: Model<any>,
    @InjectModel('Doctor') private readonly doctors: Model<any>,
    @InjectModel('Subscriber') private readonly subscribers: Model<any>,
    @InjectModel('AuditLog') private readonly audit: Model<any>,
    @InjectModel('ContactMessage') private readonly messages: Model<any>,
    private readonly settings: SettingsService,
    private readonly ai: AiUsageService,
    private readonly mail: MailService,
  ) {}

  private since(days: string | undefined) {
    const n = Math.min(Math.max(parseInt(days ?? '30', 10) || 30, 1), 365);
    return { n, from: new Date(Date.now() - n * 864e5) };
  }

  @Get('overview')
  async overview(@Query('days') days?: string) {
    const { n, from } = this.since(days);
    const inRange = { createdAt: { $gte: from } };
    const pv = { ...inRange, type: 'pageview' };
    const top = (field: string, match: any = pv, limit = 8) => this.events.aggregate([{ $match: { ...match, [field]: { $nin: [null, ''] } } }, { $group: { _id: `$${field}`, views: { $sum: 1 }, visitors: { $addToSet: '$sid' } } }, { $project: { views: 1, visitors: { $size: '$visitors' } } }, { $sort: { views: -1 } }, { $limit: limit }]);

    const [totals, daily, topPages, referrers, devices, browsers, oses, searches, sidsInRange, live, signedIn, addToCart, productViewers, checkoutViewers, ordersAgg, utm] = await Promise.all([
      this.events.aggregate([{ $match: pv }, { $group: { _id: null, views: { $sum: 1 }, visitors: { $addToSet: '$sid' }, sessions: { $addToSet: { $concat: ['$sid', { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }] } } } }, { $project: { views: 1, visitors: { $size: '$visitors' }, sessions: { $size: '$sessions' } } }]),
      this.events.aggregate([{ $match: pv }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, views: { $sum: 1 }, visitors: { $addToSet: '$sid' } } }, { $project: { views: 1, visitors: { $size: '$visitors' } } }, { $sort: { _id: 1 } }]),
      top('path', pv, 10),
      top('referrer'),
      top('device', pv, 5),
      top('browser', pv, 6),
      top('os', pv, 6),
      this.events.aggregate([{ $match: { ...inRange, type: 'search' } }, { $group: { _id: { $toLower: '$name' }, n: { $sum: 1 }, zero: { $sum: { $cond: [{ $eq: ['$meta.results', 0] }, 1, 0] } } } }, { $sort: { n: -1 } }, { $limit: 10 }]),
      this.events.distinct('sid', pv),
      this.events.distinct('sid', { type: 'pageview', createdAt: { $gte: new Date(Date.now() - 5 * 60e3) } }),
      this.events.distinct('sid', { ...pv, user: { $ne: null } }),
      this.events.distinct('sid', { ...inRange, type: 'add_to_cart' }),
      this.events.distinct('sid', { ...pv, path: /^\/products\/[^/]+/ }),
      this.events.distinct('sid', { ...pv, path: /^\/checkout/ }),
      this.orders.aggregate([{ $match: { ...inRange, status: { $nin: ['cancelled', 'refunded', 'pending_payment'] } } }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
      top('utm', pv, 6),
    ]);
    const returning = sidsInRange.length ? (await this.events.distinct('sid', { sid: { $in: sidsInRange }, createdAt: { $lt: from } })).length : 0;
    const t = totals[0] ?? { views: 0, visitors: 0, sessions: 0 };
    const byDay = new Map(daily.map((d: any) => [d._id, d]));
    const series = Array.from({ length: n }, (_, i) => { const k = day(new Date(Date.now() - (n - 1 - i) * 864e5)); const r: any = byDay.get(k); return { date: k, views: r?.views ?? 0, visitors: r?.visitors ?? 0 }; });
    const o = ordersAgg[0] ?? { orders: 0, revenue: 0 };
    return {
      days: n,
      totals: { visitors: t.visitors, pageviews: t.views, sessions: t.sessions, pagesPerSession: t.sessions ? +(t.views / t.sessions).toFixed(1) : 0, newVisitors: Math.max(t.visitors - returning, 0), returningVisitors: returning, signedInVisitors: signedIn.length, liveNow: live.length },
      series,
      topPages: topPages.map((r: any) => ({ label: r._id, value: r.views, sub: `${r.visitors} visitors` })),
      referrers: referrers.map((r: any) => ({ label: r._id, value: r.views })),
      campaigns: utm.map((r: any) => ({ label: r._id, value: r.views })),
      devices: devices.map((r: any) => ({ label: r._id, value: r.views })),
      browsers: browsers.map((r: any) => ({ label: r._id, value: r.views })),
      systems: oses.map((r: any) => ({ label: r._id, value: r.views })),
      searches: searches.map((r: any) => ({ term: r._id, count: r.n, noResults: r.zero })),
      actions: await this.events.aggregate([{ $match: { ...inRange, type: { $in: ['event', 'add_to_cart', 'chat_open'] } } }, { $group: { _id: { $ifNull: ['$name', '$type'] }, n: { $sum: 1 }, type: { $first: '$type' } } }, { $project: { label: { $cond: [{ $eq: ['$type', 'add_to_cart'] }, 'add_to_cart', '$_id'] }, n: 1 } }, { $group: { _id: '$label', n: { $sum: '$n' } } }, { $sort: { n: -1 } }]).then((r: any[]) => r.map((x) => ({ label: x._id, value: x.n }))),
      funnel: [
        { label: 'Visitors', value: t.visitors },
        { label: 'Viewed a product', value: productViewers.length },
        { label: 'Added to cart', value: addToCart.length },
        { label: 'Reached checkout', value: checkoutViewers.length },
        { label: 'Placed an order', value: o.orders },
      ],
      orders: o,
    };
  }

  @Get('chat')
  async chat(@Query('days') days?: string) {
    const { from } = this.since(days);
    const f = { createdAt: { $gte: from } };
    const [total, askers, unanswered, medical, topics, questions, recent, daily] = await Promise.all([
      this.chats.countDocuments(f),
      this.chats.distinct('sid', f),
      this.chats.countDocuments({ ...f, answered: false }),
      this.chats.countDocuments({ ...f, medical: true }),
      this.chats.aggregate([{ $match: f }, { $unwind: '$topics' }, { $group: { _id: '$topics', n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
      this.chats.aggregate([{ $match: f }, { $group: { _id: { $toLower: { $trim: { input: '$question' } } }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 15 }]),
      this.chats.find(f).sort({ createdAt: -1 }).limit(40).select('question reply topics answered createdAt sid').lean(),
      this.chats.aggregate([{ $match: f }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ]);
    const all = await this.chats.find(f).select('question').limit(3000).lean();
    const words = new Map<string, number>();
    for (const c of all) for (const w of new Set(String((c as any).question).toLowerCase().split(/[^a-zऀ-ॿ]+/).filter((x) => x.length > 2 && !STOPWORDS.has(x)))) words.set(w, (words.get(w) ?? 0) + 1);
    const withTopic = topics.reduce((s: number, t: any) => s + t.n, 0);
    return {
      total, uniqueAskers: askers.length, unanswered, medical,
      topics: topics.map((t: any) => ({ label: t._id, value: t.n })),
      otherTopics: Math.max(total - withTopic, 0),
      repeatedQuestions: questions.filter((q: any) => q.n > 1 || total < 30).map((q: any) => ({ question: q._id, count: q.n })),
      keywords: [...words].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([label, value]) => ({ label, value })),
      unansweredSamples: await this.chats.find({ ...f, answered: false }).sort({ createdAt: -1 }).limit(15).select('question createdAt').lean(),
      recent, daily: daily.map((d: any) => ({ date: d._id, count: d.n })),
    };
  }

  /** Internal assistant: answers questions about the website's numbers, using the stored analytics as its only source. */
  @Throttle({ default: { limit: 20, ttl: 60 * 1000 } })
  @Post('ask')
  @HttpCode(200)
  async ask(@Body({ schema: z.object({ question: z.string().trim().min(2).max(500), days: z.number().int().min(1).max(365).default(30), history: z.array(z.object({ from: z.enum(['me', 'bot']), text: z.string().max(2000) })).max(12).default([]) }) }) b: { question: string; days: number; history: { from: 'me' | 'bot'; text: string }[] }) {
    const [ov, chat, apptCounts, business, operations] = await Promise.all([
      this.overview(String(b.days)),
      this.chat(String(b.days)),
      this.appts.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - b.days * 864e5) } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
      this.business(b.days),
      this.operations(b.days).catch(() => ({})),
    ]);
    const data = {
      period: `last ${b.days} days`,
      traffic: { ...ov.totals, dailyVisitors: ov.series.map((d: any) => [d.date, d.visitors]) },
      topPages: ov.topPages, referrers: ov.referrers, campaigns: ov.campaigns, devices: ov.devices, browsers: ov.browsers, operatingSystems: ov.systems,
      siteSearches: ov.searches, funnel: ov.funnel, orders: ov.orders,
      business,
      operations,
      adminPanel: ADMIN_PANEL,
      appointmentsByStatus: Object.fromEntries(apptCounts.map((a: any) => [a._id, a.n])),
      chatbot: { totalQuestions: chat.total, uniqueAskers: chat.uniqueAskers, unansweredByCatalogue: chat.unanswered, medicalQuestions: chat.medical, topTopics: chat.topics, commonKeywords: chat.keywords, repeatedQuestions: chat.repeatedQuestions, recentQuestions: chat.recent.slice(0, 25).map((r: any) => r.question), unansweredQuestions: chat.unansweredSamples.map((r: any) => r.question) },
    };
    const geminiKey = await this.ai.geminiKey(decrypt);
    if (geminiKey) {
      try {
        const model = chatModel();
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          signal: AbortSignal.timeout(25_000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: 'You are the internal business assistant for Gopal Ayurvedic Center, an online Ayurveda store, talking to its owner/admin. Answer using ONLY the DATA JSON (website analytics, chatbot questions, orders and transactions, payments, customers and email verification, stock, reviews, appointments and clinic schedule, doctors, coupons, AI usage and cost, system readiness). The DATA also has an ADMINPANEL map of every admin page: when the owner asks where to do something, name the page. Questions about \'what is going on\' deserve a short briefing: money, orders needing action, appointments needing action, stock, customers, chat questions, then what is missing or broken. Treat \'needsAttention\' items as the to-do list. Facts listed under \'notTracked\' are not stored anywhere, so say so instead of guessing. Amounts are in INR. Be concise and concrete: lead with the answer, cite numbers, and add one or two practical suggestions when useful. Use short bullet points. If the data does not contain the answer, say so plainly. If traffic is zero or tiny, say tracking has only just started. Explain things the way you would to a friend who is not a numbers person: plain, simple words, short sentences, one idea at a time, and say what the number means for the business. Always reply in clear, proper English, even if the question is written in another language or mixed language.' }] },
            contents: [...b.history.slice(-8).map((h) => ({ role: h.from === 'me' ? 'user' : 'model', parts: [{ text: h.text }] })), { role: 'user', parts: [{ text: `DATA (${data.period}):\n${JSON.stringify(data)}\n\nQUESTION: ${b.question}` }] }],
            generationConfig: { maxOutputTokens: 1400, temperature: 0.2, thinkingConfig: { thinkingBudget: 512 } },
          }),
        });
        if (res.ok) {
          const j: any = await res.json();
          void this.ai.record('admin_assistant', model, j?.usageMetadata);
          const text = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('').trim();
          if (text) return { answer: text, source: 'ai' };
        }
      } catch {
        // fall back below
      }
    }
    return { answer: this.offlineAnswer(b.question, data), source: 'rules' };
  }

  /** Token use and live cost, computed from the counts Gemini reported for every call. */
  @Get('ai')
  async aiUsage(@Query('days') days?: string) {
    const { n, from } = this.since(days);
    const cfg = await this.ai.config();
    const model = chatModel();
    const f = { createdAt: { $gte: from } };
    const startOfDay = new Date(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10) + 'T00:00:00+05:30');
    const startOfMonth = new Date(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 7) + '-01T00:00:00+05:30');
    const sum = (m: any) => this.ai.usage.aggregate([{ $match: m }, { $group: { _id: null, calls: { $sum: 1 }, prompt: { $sum: '$promptTokens' }, output: { $sum: '$outputTokens' }, thinking: { $sum: '$thinkingTokens' }, total: { $sum: '$totalTokens' }, cost: { $sum: '$costUsd' } } }]).then((r: any[]) => r[0] ?? { calls: 0, prompt: 0, output: 0, thinking: 0, total: 0, cost: 0 });
    const [period, today, month, byKind, byModel, daily, topUsers] = await Promise.all([
      sum(f),
      sum({ createdAt: { $gte: startOfDay } }),
      sum({ createdAt: { $gte: startOfMonth } }),
      this.ai.usage.aggregate([{ $match: f }, { $group: { _id: '$kind', calls: { $sum: 1 }, tokens: { $sum: '$totalTokens' }, cost: { $sum: '$costUsd' } } }]),
      this.ai.usage.aggregate([{ $match: f }, { $group: { _id: '$model', calls: { $sum: 1 }, prompt: { $sum: '$promptTokens' }, output: { $sum: '$outputTokens' }, cost: { $sum: '$costUsd' } } }]),
      this.ai.usage.aggregate([{ $match: f }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, calls: { $sum: 1 }, tokens: { $sum: '$totalTokens' }, cost: { $sum: '$costUsd' } } }, { $sort: { _id: 1 } }]),
      this.ai.usage.aggregate([{ $match: { ...f, user: { $ne: null } } }, { $group: { _id: '$user', calls: { $sum: 1 }, tokens: { $sum: '$totalTokens' }, cost: { $sum: '$costUsd' } } }, { $sort: { cost: -1 } }, { $limit: 8 }]),
    ]);
    const names = await this.users.find({ _id: { $in: topUsers.map((u: any) => u._id) } }).select('name phone').lean();
    const nameOf = new Map(names.map((u: any) => [String(u._id), u.name || u.phone || 'Customer']));
    const byDay = new Map(daily.map((d: any) => [d._id, d]));
    const series = Array.from({ length: n }, (_, i) => { const k = day(new Date(Date.now() - (n - 1 - i) * 864e5)); const r: any = byDay.get(k); return { date: k, calls: r?.calls ?? 0, tokens: r?.tokens ?? 0, costUsd: r?.cost ?? 0 }; });
    const daysElapsed = Math.max(new Date().getDate(), 1);
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const fx = cfg.usdToInr;
    const money = (usd: number) => ({ usd: +usd.toFixed(6), inr: +(usd * fx).toFixed(4) });
    return {
      days: n,
      model,
      price: cfg.prices[model] ?? DEFAULT_PRICES['gemini-2.5-flash'],
      priceKnown: !!cfg.prices[model],
      usdToInr: fx,
      limits: { chatPerHour: cfg.chatPerHour, chatPerDay: cfg.chatPerDay },
      keySaved: !!(await this.ai.geminiKey(decrypt)),
      today: { ...today, cost: money(today.cost) },
      month: { ...month, cost: money(month.cost), projected: money((month.cost / daysElapsed) * daysInMonth) },
      period: { ...period, cost: money(period.cost), avgPerCallInr: period.calls ? +((period.cost * fx) / period.calls).toFixed(4) : 0 },
      byKind: byKind.map((k: any) => ({ kind: k._id, calls: k.calls, tokens: k.tokens, cost: money(k.cost) })),
      byModel: byModel.map((m: any) => ({ model: m._id, calls: m.calls, prompt: m.prompt, output: m.output, cost: money(m.cost) })),
      series: series.map((d) => ({ ...d, costInr: +(d.costUsd * fx).toFixed(4) })),
      topUsers: topUsers.map((u: any) => ({ name: nameOf.get(String(u._id)) ?? 'Customer', calls: u.calls, tokens: u.tokens, cost: money(u.cost) })),
    };
  }

  /** Customer chat limits and the rates used to price tokens. */
  @Put('ai-settings')
  async setAi(@Body({ schema: aiSettingsSchema }) b: z.infer<typeof aiSettingsSchema>) {
    const cur: any = await this.settings.get('ai');
    const prices = { ...(cur.prices ?? {}) };
    if (b.model && b.input != null && b.output != null) prices[b.model] = { input: b.input, output: b.output };
    await this.settings.set('ai', { chatPerHour: b.chatPerHour, chatPerDay: b.chatPerDay, usdToInr: b.usdToInr, prices });
    return { saved: true };
  }

  /** Orders, money, customers, stock, reviews and coupons: the numbers behind "what's going on in my business". */
  private async business(days: number) {
    const from = new Date(Date.now() - days * 864e5);
    const prev = new Date(from.getTime() - days * 864e5);
    const paid = { status: { $nin: ['cancelled', 'refunded', 'pending_payment'] } };
    const sum = (m: any) => this.orders.aggregate([{ $match: m }, { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$total' }, discounts: { $sum: '$discount' }, delivery: { $sum: '$delivery' } } }]).then((r: any[]) => r[0] ?? { orders: 0, revenue: 0, discounts: 0, delivery: 0 });
    const [cur, before, byStatus, byPayment, topProducts, byDay, recent, customers, newCustomers, lowStock, pendingReviews, couponUse, activeCoupons, cancelled] = await Promise.all([
      sum({ createdAt: { $gte: from }, ...paid }),
      sum({ createdAt: { $gte: prev, $lt: from }, ...paid }),
      this.orders.aggregate([{ $match: { createdAt: { $gte: from } } }, { $group: { _id: '$status', n: { $sum: 1 }, amount: { $sum: '$total' } } }]),
      this.orders.aggregate([{ $match: { createdAt: { $gte: from }, ...paid } }, { $group: { _id: '$paymentMode', n: { $sum: 1 }, amount: { $sum: '$total' } } }]),
      this.orders.aggregate([{ $match: { createdAt: { $gte: from }, ...paid } }, { $unwind: '$items' }, { $group: { _id: { name: '$items.name', pack: '$items.packLabel' }, qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } }, { $sort: { revenue: -1 } }, { $limit: 8 }]),
      this.orders.aggregate([{ $match: { createdAt: { $gte: from }, ...paid } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } }, orders: { $sum: 1 }, revenue: { $sum: '$total' } } }, { $sort: { _id: 1 } }]),
      this.orders.find({ createdAt: { $gte: from } }).sort({ createdAt: -1 }).limit(15).select('number total status paymentMode payment.status coupon address.name address.city items.name items.qty createdAt').lean(),
      this.users.countDocuments({ role: 'customer' }),
      this.users.countDocuments({ role: 'customer', createdAt: { $gte: from } }),
      this.products.find({ visible: true }).select('name packs').lean().then((ps: any[]) => ps.flatMap((p) => (p.packs ?? []).filter((k: any) => k.stock <= 5).map((k: any) => ({ product: p.name, pack: k.label, stock: k.stock }))).slice(0, 15)),
      this.reviews.countDocuments({ status: 'pending' }),
      this.coupons.find({ used: { $gt: 0 } }).sort({ used: -1 }).limit(5).select('code used usageLimit forEmail').lean(),
      this.coupons.countDocuments({ active: true }),
      this.orders.countDocuments({ createdAt: { $gte: from }, status: { $in: ['cancelled', 'refunded'] } }),
    ]);
    const growth = before.revenue ? +(((cur.revenue - before.revenue) / before.revenue) * 100).toFixed(1) : null;
    return {
      sales: { orders: cur.orders, revenue: Math.round(cur.revenue), averageOrderValue: cur.orders ? Math.round(cur.revenue / cur.orders) : 0, discountsGiven: Math.round(cur.discounts), deliveryCollected: Math.round(cur.delivery), previousPeriodRevenue: Math.round(before.revenue), previousPeriodOrders: before.orders, revenueGrowthPercent: growth, cancelledOrRefunded: cancelled },
      ordersByStatus: Object.fromEntries(byStatus.map((s: any) => [s._id, { orders: s.n, amount: Math.round(s.amount) }])),
      paymentModes: byPayment.reduce((acc: Record<string, { orders: number; amount: number }>, s: any) => {
        const k = s._id === 'cashfree' ? 'Online payment (Cashfree)' : 'Older orders placed before online payments';
        acc[k] = { orders: (acc[k]?.orders ?? 0) + s.n, amount: (acc[k]?.amount ?? 0) + Math.round(s.amount) };
        return acc;
      }, {}),
      dailySales: byDay.map((d: any) => ({ date: d._id, orders: d.orders, revenue: Math.round(d.revenue) })),
      topSellingProducts: topProducts.map((p: any) => ({ product: `${p._id.name} (${p._id.pack})`, unitsSold: p.qty, revenue: Math.round(p.revenue) })),
      recentOrders: recent.map((o: any) => ({ number: o.number, total: o.total, status: o.status, payment: o.paymentMode === 'cashfree' ? 'online' : 'older order', paid: o.payment?.status, customer: o.address?.name, city: o.address?.city, items: (o.items ?? []).map((i: any) => `${i.name} ×${i.qty}`).join(', '), coupon: o.coupon, at: o.createdAt })),
      customers: { total: customers, newInPeriod: newCustomers },
      lowStock, reviewsAwaitingApproval: pendingReviews, activeCoupons, mostUsedCoupons: couponUse,
    };
  }


  /** The day-to-day picture: what needs action now, the clinic schedule, customers, AI cost and whether each service is set up. */
  private async operations(days: number) {
    const from = new Date(Date.now() - days * 864e5);
    const ist = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
    const todayStr = ist();
    const weekEnd = ist(new Date(Date.now() + 7 * 864e5));
    const apptRow = (a: any) => ({ ref: a.ref, patient: a.name, phone: a.phone, date: a.date, time: a.slot, how: a.mode, status: a.status, doctor: a.doctor?.name, concern: a.concern, meetingLink: a.meetingLink ? 'added' : a.mode === 'video' ? 'MISSING' : 'not needed', pendingRequest: a.request?.status === 'pending' ? `${a.request.date} ${a.request.slot}${a.request.reason ? ` (${a.request.reason})` : ''}` : undefined, coupon: a.coupon });
    const startOfMonth = new Date(`${todayStr.slice(0, 7)}-01T00:00:00+05:30`);
    const [newMessages, overdue, today, upcoming, requests, unconfirmed, apptTotals, topConcerns, doctors, pendingPay, toPack, toShip, inTransit, unpaid, users, verified, withEmail, buyers, repeatBuyers, subs, ratings, reviewStatus, coupons, aiMonth, aiToday, recentAudit, outOfStock, hidden, cfg, store, delivery] = await Promise.all([
      this.messages.countDocuments({ status: 'new' }),
      this.appts.find({ date: { $lt: todayStr }, status: { $in: ['new', 'confirmed'] } }).populate('doctor', 'name').sort({ date: -1 }).limit(15).lean(),
      this.appts.find({ date: todayStr, status: { $ne: 'cancelled' } }).populate('doctor', 'name').sort({ slot: 1 }).limit(20).lean(),
      this.appts.find({ date: { $gt: todayStr, $lte: weekEnd }, status: { $in: ['new', 'confirmed'] } }).populate('doctor', 'name').sort({ date: 1, slot: 1 }).limit(25).lean(),
      this.appts.find({ 'request.status': 'pending' }).populate('doctor', 'name').limit(20).lean(),
      this.appts.find({ status: 'new', date: { $gte: todayStr } }).populate('doctor', 'name').sort({ date: 1 }).limit(20).lean(),
      this.appts.aggregate([{ $match: { createdAt: { $gte: from } } }, { $group: { _id: null, booked: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }, cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }, withCoupon: { $sum: { $cond: [{ $ifNull: ['$coupon', false] }, 1, 0] } } } }]).then((r: any[]) => r[0] ?? { booked: 0, completed: 0, cancelled: 0, withCoupon: 0 }),
      this.appts.aggregate([{ $match: { createdAt: { $gte: from }, concern: { $nin: [null, ''] } } }, { $group: { _id: '$concern', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]),
      this.doctors.find({ visible: true }).select('name title').lean(),
      this.orders.aggregate([{ $match: { status: 'pending_payment' } }, { $group: { _id: null, n: { $sum: 1 }, amount: { $sum: '$total' }, oldest: { $min: '$createdAt' } } }]).then((r: any[]) => r[0] ?? { n: 0, amount: 0 }),
      this.orders.countDocuments({ status: { $in: ['placed', 'confirmed'] } }),
      this.orders.countDocuments({ status: 'packed' }),
      this.orders.countDocuments({ status: 'shipped' }),
      this.orders.countDocuments({ status: { $nin: ['pending_payment', 'cancelled', 'refunded'] }, 'payment.status': { $nin: ['paid', 'refunded'] } }),
      this.users.countDocuments({ role: 'customer' }),
      this.users.countDocuments({ role: 'customer', emailVerified: true }),
      this.users.countDocuments({ role: 'customer', email: { $nin: [null, ''] } }),
      this.orders.aggregate([{ $match: { status: { $nin: ['pending_payment', 'cancelled', 'refunded'] }, user: { $ne: null } } }, { $group: { _id: '$user', n: { $sum: 1 } } }]),
      this.orders.aggregate([{ $match: { status: { $nin: ['pending_payment', 'cancelled', 'refunded'] }, user: { $ne: null } } }, { $group: { _id: '$user', n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }, { $count: 'n' }]).then((r: any[]) => r[0]?.n ?? 0),
      this.subscribers.countDocuments({}),
      this.reviews.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]).then((r: any[]) => r[0] ?? { avg: 0, n: 0 }),
      this.reviews.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      this.coupons.find({ active: true }).sort({ createdAt: -1 }).limit(12).select('code type value minOrder used usageLimit expiresAt forEmail').lean(),
      this.ai.usage.aggregate([{ $match: { createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, calls: { $sum: 1 }, tokens: { $sum: '$totalTokens' }, cost: { $sum: '$costUsd' } } }]).then((r: any[]) => r[0] ?? { calls: 0, tokens: 0, cost: 0 }),
      this.ai.usage.aggregate([{ $match: { createdAt: { $gte: new Date(`${todayStr}T00:00:00+05:30`) } } }, { $group: { _id: null, calls: { $sum: 1 }, cost: { $sum: '$costUsd' } } }]).then((r: any[]) => r[0] ?? { calls: 0, cost: 0 }),
      this.audit.find({}).sort({ createdAt: -1 }).limit(8).select('email method path status createdAt').lean(),
      this.products.find({ visible: true }).select('name packs').lean().then((ps: any[]) => ps.filter((p) => (p.packs ?? []).length && (p.packs ?? []).every((k: any) => k.stock <= 0)).map((p) => p.name)),
      this.products.countDocuments({ visible: false }),
      this.ai.config(),
      this.settings.get<any>('store'),
      this.settings.get<any>('delivery'),
    ]);
    const fx = (cfg as any).usdToInr ?? 88;
    const reviewCounts = Object.fromEntries(reviewStatus.map((r: any) => [r._id, r.n]));
    const adminMails = await this.mail.adminRecipients().catch(() => [] as string[]);
    const ready = {
      onlinePayments: !!(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY) ? 'configured (Cashfree)' : 'NOT configured: customers cannot pay',
      paymentWebhook: 'cannot be checked from here; make sure the Cashfree dashboard webhook points to this server',
      emailSending: process.env.RESEND_API_KEY ? 'configured (Resend)' : 'NOT configured: no customer emails are sent',
      adminNotificationEmails: adminMails.length ? `${adminMails.length} recipient(s)` : 'NONE: new order and booking alerts reach nobody. Set a real email in Settings',
      aiAssistant: process.env.GEMINI_API_KEY ? 'configured' : 'key is saved in Settings or missing',
      signInCodesVisibleInApi: process.env.OTP_DEV_ECHO === 'true' ? 'YES (unsafe for a live site)' : 'no',
      storeDetails: store.phone && store.address ? 'complete' : 'phone or address missing in Settings',
    };
    const needsAttention: string[] = [];
    if (requests.length) needsAttention.push(`${requests.length} reschedule request(s) waiting for a decision`);
    if (overdue.length) needsAttention.push(`${overdue.length} appointment(s) are past their date but still open (${overdue.slice(0, 4).map((a: any) => a.ref).join(', ')}); mark them completed or cancelled`);
    if (unconfirmed.length) needsAttention.push(`${unconfirmed.length} appointment(s) not yet confirmed`);
    const noLink = [...today, ...upcoming].filter((a: any) => a.mode === 'video' && a.status === 'confirmed' && !a.meetingLink).length;
    if (noLink) needsAttention.push(`${noLink} confirmed video appointment(s) in the next 7 days have no meeting link`);
    if (newMessages) needsAttention.push(`${newMessages} contact-form message(s) not yet replied to (Messages page)`);
    if (toPack) needsAttention.push(`${toPack} order(s) paid and waiting to be packed`);
    if (toShip) needsAttention.push(`${toShip} order(s) packed and waiting to be shipped`);
    if (unpaid) needsAttention.push(`${unpaid} active order(s) whose payment is not marked paid`);
    if (pendingPay.n) needsAttention.push(`${pendingPay.n} checkout(s) started but not paid (₹${Math.round(pendingPay.amount)}); the customers may have abandoned them`);
    if (outOfStock.length) needsAttention.push(`Out of stock: ${outOfStock.slice(0, 6).join(', ')}`);
    if (reviewCounts.pending) needsAttention.push(`${reviewCounts.pending} review(s) waiting for approval`);
    if (!adminMails.length) needsAttention.push('No real admin notification email is set');
    if (ready.signInCodesVisibleInApi.startsWith('YES')) needsAttention.push('Sign-in codes are exposed by the API. Set OTP_DEV_ECHO=false in the server settings before going live');
    return {
      today: { date: todayStr, appointments: today.map(apptRow) },
      next7DaysAppointments: upcoming.map(apptRow),
      pastDateButStillOpen: overdue.map(apptRow),
      rescheduleRequests: requests.map(apptRow),
      unconfirmedAppointments: unconfirmed.map(apptRow),
      clinic: { periodBooked: apptTotals.booked, completed: apptTotals.completed, cancelled: apptTotals.cancelled, personalCouponsIssued: apptTotals.withCoupon, topConcerns: topConcerns.map((c: any) => ({ concern: c._id, bookings: c.n })), doctors: doctors.map((d: any) => d.name), slotsPerDay: 8, bookingsPerSlot: 2 },
      orderPipeline: { waitingToPack: toPack, waitingToShip: toShip, inTransit, paymentNotReceived: unpaid, checkoutsNotPaid: { count: pendingPay.n, amount: Math.round(pendingPay.amount ?? 0) } },
      customers: { total: users, withEmail, emailVerified: verified, whoHaveBought: buyers.length, repeatBuyers, newsletterSubscribers: subs },
      reviews: { approvedCount: ratings.n, averageRating: +(ratings.avg || 0).toFixed(2), byStatus: reviewCounts },
      catalogue: { hiddenProducts: hidden, outOfStock },
      activeCoupons: coupons.map((c: any) => ({ code: c.code, off: c.type === 'percent' ? `${c.value}%` : `₹${c.value}`, minOrder: c.minOrder, used: c.used, limit: c.usageLimit, expires: c.expiresAt, personalFor: c.forEmail ? 'one customer' : 'everyone' })),
      aiCost: { thisMonth: { calls: aiMonth.calls, tokens: aiMonth.tokens, usd: +aiMonth.cost.toFixed(4), inr: +(aiMonth.cost * fx).toFixed(2) }, today: { calls: aiToday.calls, inr: +(aiToday.cost * fx).toFixed(2) }, limitsPerCustomer: { perHour: (cfg as any).chatPerHour, perDay: (cfg as any).chatPerDay } },
      recentAdminActions: recentAudit.map((a: any) => `${a.email ?? 'admin'} ${a.method} ${a.path} (${a.status})`),
      systemReadiness: ready,
      needsAttention,
      deliveryRule: { freeAbove: delivery.freeAbove, fromPincode: delivery.originPincode },
      notTracked: ['Customer location beyond the delivery city and pincode', 'Product cost or profit margin: only sales revenue is known', 'Payment gateway fees and settlement dates'],
    };
  }

  /** Used when no Gemini key is saved: picks the matching section of the data and states it plainly. */
  private offlineAnswer(q: string, d: any) {
    const l = q.toLowerCase();
    const list = (a: any[], f: (x: any) => string) => (a.length ? a.slice(0, 5).map((x) => `• ${f(x)}`).join('\n') : '• No data yet');
    const bz = d.business;
    if (/revenue|sales|sale |earn|kamai|income|transaction|payment|order|paisa/.test(l) && !/funnel|convert/.test(l)) return `Business (${d.period}):\n• Orders: ${bz.sales.orders} · Revenue ₹${bz.sales.revenue} · Avg order ₹${bz.sales.averageOrderValue}\n• Previous period: ${bz.sales.previousPeriodOrders} orders, ₹${bz.sales.previousPeriodRevenue}${bz.sales.revenueGrowthPercent != null ? ` (${bz.sales.revenueGrowthPercent}% change)` : ''}\n• Cancelled/refunded: ${bz.sales.cancelledOrRefunded}\n\nTop sellers:\n${list(bz.topSellingProducts, (p) => `${p.product}: ${p.unitsSold} sold, ₹${p.revenue}`)}\n\nRecent orders:\n${list(bz.recentOrders, (o) => `${o.number} · ₹${o.total} · ${o.status} · ${o.customer ?? ''}`)}`;
    const op = d.operations;
    if (op?.needsAttention && /attention|todo|to-do|to do|pending|action|urgent|going on|summary|briefing|overview|status|today|gap|missing|wrong|issue|problem/.test(l)) {
      return `What needs attention now:\n${op.needsAttention.length ? op.needsAttention.map((x: string) => `• ${x}`).join('\n') : '• Nothing urgent'}\n\nToday: ${op.today.appointments.length} appointment(s). Next 7 days: ${op.next7DaysAppointments.length}.\nOrders: ${bz.sales.orders} paid in ${d.period}, revenue ₹${bz.sales.revenue}.\nSystem: payments ${op.systemReadiness.onlinePayments}; email ${op.systemReadiness.emailSending}; admin alerts ${op.systemReadiness.adminNotificationEmails}.`;
    }
    if (op && /appointment|booking|consult|patient|doctor|clinic|reschedul/.test(l)) {
      const row = (a: any) => `${a.ref} · ${a.patient} · ${a.date} ${a.time} · ${a.how} · ${a.status}${a.pendingRequest ? ` · wants ${a.pendingRequest}` : ''}`;
      return `Appointments (${d.period}): ${op.clinic.periodBooked} booked, ${op.clinic.completed} completed, ${op.clinic.cancelled} cancelled.\n\nToday:\n${list(op.today.appointments, row)}\n\nNext 7 days:\n${list(op.next7DaysAppointments, row)}\n\nReschedule requests:\n${list(op.rescheduleRequests, row)}`;
    }
    if (op && /ai cost|token|gemini|spend/.test(l)) return `AI cost this month: ₹${op.aiCost.thisMonth.inr} (${op.aiCost.thisMonth.calls} calls, ${op.aiCost.thisMonth.tokens} tokens). Today: ₹${op.aiCost.today.inr}.`;
    if (op && /coupon|discount/.test(l)) return `Active coupons:\n${list(op.activeCoupons, (c) => `${c.code}: ${c.off} off, used ${c.used}${c.limit ? `/${c.limit}` : ''} (${c.personalFor})`)}`;
    if (/stock|inventory/.test(l)) return `Low stock (≤5 units):\n${list(bz.lowStock, (s) => `${s.product} (${s.pack}): ${s.stock}`)}`;
    if (/customer|user|signup|sign up/.test(l)) return `${bz.customers.total} customers in total, ${bz.customers.newInPeriod} new in the ${d.period}.`;
    if (/chat|question|pucha|puchh|pooch|sawal|savaal|ask|bot/.test(l)) return `The chat assistant got ${d.chatbot.totalQuestions} questions from ${d.chatbot.uniqueAskers} people (${d.period}).\n\nTop topics:\n${list(d.chatbot.topTopics, (t) => `${t.label}: ${t.value}`)}\n\nCommon words:\n${list(d.chatbot.commonKeywords, (t) => `${t.label} (${t.value})`)}\n\nCould not answer: ${d.chatbot.unansweredByCatalogue}`;
    if (/page|popular|most viewed/.test(l)) return `Most viewed pages (${d.period}):\n${list(d.topPages, (t) => `${t.label}: ${t.value} views, ${t.sub}`)}`;
    if (/source|referr|where.*(come|from)|campaign/.test(l)) return `Traffic sources:\n${list(d.referrers, (t) => `${t.label}: ${t.value}`)}`;
    if (/device|mobile|desktop|browser/.test(l)) return `Devices:\n${list(d.devices, (t) => `${t.label}: ${t.value}`)}\n\nBrowsers:\n${list(d.browsers, (t) => `${t.label}: ${t.value}`)}`;
    if (/search/.test(l)) return `Top site searches:\n${list(d.siteSearches, (t) => `${t.term}: ${t.count}${t.noResults ? ` (${t.noResults} with no results)` : ''}`)}`;
    if (/funnel|convert|cart|checkout|order|sale/.test(l)) return `Funnel (${d.period}):\n${d.funnel.map((f: any) => `• ${f.label}: ${f.value}`).join('\n')}\nRevenue: ₹${Math.round(d.orders.revenue)}`;
    const t = d.traffic;
    return `${d.period}: ${t.visitors} visitors, ${t.pageviews} page views, ${t.sessions} sessions (${t.newVisitors} new, ${t.returningVisitors} returning). ${t.liveNow} on the site right now.\n\n(Add a Gemini key in Settings to get written, deeper answers.)`;
  }
}
