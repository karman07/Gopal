import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { SettingsService } from './settings.service.js';

/** Appointment rules. Kept in step with appointments.controller.ts. */
const SLOTS = ['10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'];

export interface ChatLink { label: string; href: string }

/** What a page is for. The assistant may only send customers to pages listed here. */
const PAGES: { href: string; label: string; about: string; match: RegExp }[] = [
  { href: '/consultation', label: 'Book a consultation', about: 'Book a phone, video or in-clinic consultation with our vaidya. Pick a date and time slot.', match: /appointment|consult|book|vaidya|doctor|slot|clinic|video call|phone call|meet/i },
  { href: '/appointments', label: 'Track my appointment', about: 'See booked appointments, the meeting link, status and history. Ask to reschedule or cancel here.', match: /my appointment|track.*appointment|appointment.*(status|link|update|cancel|resched|change|move)|resched|meeting link|join/i },
  { href: '/orders', label: 'My orders', about: 'See every order, its delivery progress and tracking number. Cancel an order that has not shipped.', match: /order|track|deliver|ship|parcel|package|where is|cancel|refund|return/i },
  { href: '/profile?tab=account', label: 'My account', about: 'Edit personal details, addresses and verify your email.', match: /profile|account|address|email|verify|phone number|details/i },
  { href: '/wishlist', label: 'My wishlist', about: 'Products the customer has saved.', match: /wishlist|saved|favourite|favorite/i },
  { href: '/products', label: 'Shop all products', about: 'Browse every product, filter by health concern or category.', match: /shop|products|buy|catalogue|catalog|range|all items/i },
  { href: '/dosha-quiz', label: 'Take the dosha quiz', about: 'A short quiz that suggests products for the customer\'s body type.', match: /dosha|vata|pitta|kapha|prakriti|body type|quiz/i },
  { href: '/diseases', label: 'Diseases A–Z', about: 'Plain-language guides on common health conditions, with related products.', match: /disease|condition|symptom|a-z|a to z/i },
  { href: '/blog', label: 'Read the journal', about: 'Articles on Ayurveda and healthy living.', match: /blog|article|journal|read/i },
  { href: '/contact', label: 'Contact us', about: 'Store address, phone, email and a message form.', match: /contact|address|location|where.*(clinic|store|shop)|phone|call you|email you|reach|timing|open|hours/i },
  { href: '/shipping', label: 'Shipping policy', about: 'Delivery charges, free-shipping threshold and delivery times.', match: /shipping|delivery (charge|fee|cost|time)|free delivery|how long/i },
  { href: '/refund', label: 'Refund policy', about: 'When refunds are given and how long they take.', match: /refund|money back|return/i },
  { href: '/cancellation', label: 'Cancellation policy', about: 'How and when an order can be cancelled.', match: /cancel/i },
  { href: '/privacy', label: 'Privacy policy', about: 'How personal data is used.', match: /privacy|my data|data safe/i },
  { href: '/terms', label: 'Terms of use', about: 'Terms for using the site.', match: /terms/i },
  { href: '/about', label: 'About us', about: 'The story, values and licences of Gopal Ayurvedic Center.', match: /about|who are you|licen[sc]e|ayush|gmp|fssai|certif/i },
];

@Injectable()
export class SiteKnowledgeService {
  constructor(
    @InjectModel('Appointment') private readonly appts: Model<any>,
    @InjectModel('Order') private readonly orders: Model<any>,
    @InjectModel('Doctor') private readonly doctors: Model<any>,
    @InjectModel('Coupon') private readonly coupons: Model<any>,
    private readonly settings: SettingsService,
  ) {}

  /** Pages the customer can be sent to, picked from the question. Appointment links include the reference when the customer has one. */
  linksFor(question: string, mine?: { appointments: any[]; orders: any[] }): ChatLink[] {
    const out: ChatLink[] = [];
    const hasAppt = !!mine?.appointments.length;
    for (const p of PAGES) {
      if (!p.match.test(question)) continue;
      // asking about "my appointment" with a booking on file goes to tracking, otherwise to booking
      if (p.href === '/appointments' && !hasAppt) continue;
      if (p.href === '/consultation' && hasAppt && /my appointment|resched|cancel|meeting link|status|join/i.test(question)) continue;
      out.push({ label: p.label, href: p.href });
    }
    if (hasAppt) {
      const a = mine!.appointments.find((x) => !['cancelled', 'completed'].includes(x.status)) ?? mine!.appointments[0];
      const i = out.findIndex((l) => l.href === '/appointments');
      if (i >= 0) out[i] = { label: `Open appointment ${a.ref}`, href: `/appointments?ref=${encodeURIComponent(a.ref)}` };
    }
    return out.slice(0, 3);
  }

  /** Everything the assistant knows about the signed-in customer's own appointments and orders. */
  async customerContext(userId: string) {
    const [appointments, orders] = await Promise.all([
      this.appts.find({ user: userId }).populate('doctor', 'name').sort({ createdAt: -1 }).limit(5).lean(),
      this.orders.find({ user: userId }).sort({ createdAt: -1 }).limit(5).select('number status total items.name items.qty tracking createdAt payment.status').lean(),
    ]);
    return {
      appointments: appointments.map((a: any) => ({
        ref: a.ref, date: a.date, time: a.slot, how: a.mode, status: a.status, doctor: a.doctor?.name, concern: a.concern,
        meetingLink: a.status === 'cancelled' ? undefined : a.meetingLink || undefined,
        rescheduleRequest: a.request?.status ? `${a.request.status} (${a.request.date} ${a.request.slot})` : undefined,
        personalCoupon: a.coupon || undefined, link: `/appointments?ref=${a.ref}`,
      })),
      orders: orders.map((o: any) => ({
        number: o.number, status: o.status, total: o.total, items: (o.items ?? []).map((i: any) => `${i.name} ×${i.qty}`).join(', '),
        paymentStatus: o.payment?.status, tracking: o.tracking?.number ? `${o.tracking.carrier ?? 'Courier'} ${o.tracking.number}` : undefined, link: '/orders',
      })),
    };
  }

  /** Static facts about how the shop and clinic work, plus live clinic details from Settings. Safe to show customers. */
  async guide() {
    const [store, delivery, doctors] = await Promise.all([
      this.settings.get<any>('store'),
      this.settings.get<any>('delivery'),
      this.doctors.find({ visible: true }).sort({ order: 1 }).select('name title experience specialities languages').lean(),
    ]);
    return {
      shop: { name: store.name, address: store.address || undefined, phone: store.phone || undefined, email: store.email || undefined, timings: store.timings || undefined },
      pages: PAGES.map((p) => ({ page: p.href, name: p.label, about: p.about })),
      appointments: {
        howToBook: 'Open Book a consultation (/consultation), choose a doctor if you like, a date, a time slot and how you want to talk, then confirm. No payment is taken to book.',
        modes: ['phone call', 'video call', 'in clinic'],
        timeSlots: SLOTS,
        bookingWindow: 'Any day from today up to 30 days ahead. A slot that is already full cannot be chosen.',
        afterBooking: 'The customer is taken to the tracking page and gets a confirmation email with a reference number.',
        statuses: { new: 'received, waiting for the clinic to confirm', confirmed: 'confirmed by the clinic; the meeting link appears for video calls', completed: 'consultation done', cancelled: 'cancelled' },
        tracking: 'On /appointments the customer sees status, history, meeting link and any personal coupon from the clinic.',
        changes: 'To change the time, use Request reschedule on the tracking page; the clinic approves or declines and the customer is emailed. The customer can also cancel there.',
        signIn: 'Booking and tracking work best when signed in with the same phone number.',
      },
      doctors: doctors.map((d: any) => ({ name: d.name, title: d.title, experience: d.experience, specialities: d.specialities, languages: d.languages })),
      orders: {
        payment: 'Online payment only (cards, UPI, net banking and wallets through Cashfree). There is no cash on delivery.',
        tracking: 'On /orders the customer sees progress (placed, packed, shipped, delivered) and the courier tracking number once shipped.',
        cancelling: 'An order can be cancelled from /orders until it ships. Paid orders are refunded to the original payment method.',
        delivery: { freeAbove: delivery.freeAbove, rule: 'Delivery charge depends on distance from our dispatch location; orders above the free-shipping amount ship free.' },
        emails: 'The customer receives emails when the order is placed, packed, shipped, delivered or cancelled.',
      },
      account: 'Sign in with a mobile number and a one-time code. Adding and verifying an email is optional but recommended.',
    };
  }
}
