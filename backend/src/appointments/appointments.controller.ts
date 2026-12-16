import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Model } from 'mongoose';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { AdminGuard, AuthGuard, Perm } from '../common/guards.js';
import { MailService } from '../common/mail.service.js';

/** Time slots a patient can pick, and how many bookings one slot can take. */
export const SLOTS = ['10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'];
const PER_SLOT = 2;
const MAX_DAYS_AHEAD = 30;

const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); // IST date
const bookSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,16}$/, 'Enter a valid phone number'),
  age: z.number().int().min(0).max(120).optional(),
  gender: z.enum(['female', 'male', 'other']).optional(),
  mode: z.enum(['phone', 'video', 'clinic']).default('phone'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(SLOTS as [string, ...string[]]),
  doctor: z.string().optional(),
  concern: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1500).optional(),
});
const lookupSchema = z.object({ ref: z.string().trim().min(4).max(20), phone: z.string().trim().min(7).max(20) });
const rescheduleSchema = lookupSchema.extend({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slot: z.enum(SLOTS as [string, ...string[]]), reason: z.string().trim().max(300).optional() });
const couponSchema = z.object({ type: z.enum(['percent', 'flat']), value: z.number().positive().max(100000), minOrder: z.number().min(0).default(0), maxDiscount: z.number().positive().optional(), validDays: z.number().int().min(1).max(365).default(30) });
const digits = (s: string) => String(s ?? '').replace(/\D/g, '').slice(-10);
const publicView = (a: any) => ({ ref: a.ref, name: a.name, phone: a.phone, date: a.date, slot: a.slot, mode: a.mode, status: a.status, doctor: a.doctor?.name, concern: a.concern, meetingLink: a.status === 'cancelled' ? undefined : a.meetingLink, note: a.adminNote, coupon: a.coupon, closed: a.closed, request: a.request?.status ? { date: a.request.date, slot: a.request.slot, status: a.request.status, reason: a.request.reason } : undefined, timeline: (a.timeline ?? []).map((t: any) => ({ at: t.at, event: t.event, note: t.note, by: t.by })) });
const patchSchema = z.object({ status: z.enum(['new', 'confirmed', 'completed', 'cancelled']).optional(), meetingLink: z.union([z.url(), z.literal('')]).optional(), closed: z.boolean().optional(), requestDecision: z.enum(['approve', 'reject']).optional(), adminNote: z.string().max(1000).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), slot: z.enum(SLOTS as [string, ...string[]]).optional(), doctor: z.string().optional() });

@Controller()
export class AppointmentsController {
  constructor(
    @InjectModel('Appointment') private readonly appts: Model<any>,
    @InjectModel('Doctor') private readonly doctors: Model<any>,
    @InjectModel('Disease') private readonly diseases: Model<any>,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
  ) {}

  @Get('doctors')
  doctorList() {
    return this.doctors.find({ visible: true }).sort({ order: 1, name: 1 }).lean();
  }

  @Get('diseases')
  diseaseList() {
    return this.diseases.find({ visible: true }).select('-description -tips').populate('concern', 'name slug').sort({ name: 1 }).lean();
  }

  @Get('diseases/:slug')
  async disease(@Param('slug') slug: string) {
    const d = await this.diseases.findOne({ slug, visible: true }).populate('concern', 'name slug').lean();
    if (!d) throw new NotFoundException();
    return d;
  }

  /** Booked-up slots for a date, so the form can disable them. */
  @Get('appointments/slots')
  async slots(@Query('date') date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new BadRequestException('Invalid date');
    const rows = await this.appts.aggregate([{ $match: { date, status: { $ne: 'cancelled' } } }, { $group: { _id: '$slot', n: { $sum: 1 } } }]);
    const taken = new Map(rows.map((r: any) => [r._id, r.n]));
    return SLOTS.map((slot) => ({ slot, available: (taken.get(slot) ?? 0) < PER_SLOT }));
  }

  @Throttle({ default: { limit: 5, ttl: 60 * 1000 } })
  @Post('appointments')
  @HttpCode(200)
  async book(@Body({ schema: bookSchema }) b: z.infer<typeof bookSchema>, @Req() req: any) {
    const min = today();
    const max = new Date(Date.parse(min) + MAX_DAYS_AHEAD * 864e5).toISOString().slice(0, 10);
    if (b.date < min || b.date > max) throw new BadRequestException(`Choose a date within the next ${MAX_DAYS_AHEAD} days`);
    if (new Date(`${b.date}T00:00:00Z`).getUTCDay() === 0) throw new BadRequestException('The clinic is closed on Sundays');
    const full = await this.appts.countDocuments({ date: b.date, slot: b.slot, status: { $ne: 'cancelled' } });
    if (full >= PER_SLOT) throw new BadRequestException('That slot was just taken. Please pick another time.');

    let user: string | undefined;
    const h: string = req.headers?.authorization ?? '';
    if (h.startsWith('Bearer ')) user = await this.jwt.verifyAsync(h.slice(7)).then((p: any) => p.sub).catch(() => undefined);

    const ref = `APT-${new Date().getFullYear().toString().slice(2)}${String(randomInt(0, 1e6)).padStart(6, '0')}`;
    const doc = await this.appts.create({ ...b, doctor: b.doctor || undefined, ref, user, timeline: [{ event: 'Booked', by: 'patient', at: new Date() }] });
    const full2 = await this.appts.findById(doc._id).populate('doctor', 'name title').lean();
    void this.mail.appointmentBooked(full2); // fire-and-forget: never fails the booking
    return { ref, date: b.date, slot: b.slot };
  }

  /** Lets a patient look up their booking with the reference and phone. */
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Get('appointments/track')
  async track(@Query('ref') ref: string, @Query('phone') phone: string) {
    return publicView(await this.owned(ref, phone));
  }

  /** Signed-in patients see all their bookings in one place. */
  @UseGuards(AuthGuard)
  @Get('appointments/mine')
  async mine(@Req() req: any) {
    const rows = await this.appts.find({ user: req.user.sub }).populate('doctor', 'name').sort({ date: -1, slot: 1 }).limit(100).lean();
    return rows.map(publicView);
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('appointments/track/cancel')
  @HttpCode(200)
  async cancel(@Body({ schema: lookupSchema }) b: z.infer<typeof lookupSchema>) {
    const a = await this.owned(b.ref, b.phone);
    if (!['new', 'confirmed'].includes(a.status)) throw new BadRequestException('This appointment can no longer be cancelled');
    const u: any = await this.appts.findByIdAndUpdate(a._id, { $set: { status: 'cancelled' }, $unset: { request: 1 }, $push: { timeline: { event: 'Cancelled', by: 'patient', at: new Date() } } }, { returnDocument: 'after' }).populate('doctor', 'name title').lean();
    void this.mail.appointmentRequest(u, 'cancelled');
    return publicView(u);
  }

  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Post('appointments/track/reschedule')
  @HttpCode(200)
  async reschedule(@Body({ schema: rescheduleSchema }) b: z.infer<typeof rescheduleSchema>) {
    const a = await this.owned(b.ref, b.phone);
    if (!['new', 'confirmed'].includes(a.status)) throw new BadRequestException('This appointment can no longer be rescheduled');
    const min = today();
    const max = new Date(Date.parse(min) + MAX_DAYS_AHEAD * 864e5).toISOString().slice(0, 10);
    if (b.date < min || b.date > max) throw new BadRequestException(`Choose a date within the next ${MAX_DAYS_AHEAD} days`);
    if (new Date(`${b.date}T00:00:00Z`).getUTCDay() === 0) throw new BadRequestException('The clinic is closed on Sundays');
    if ((await this.appts.countDocuments({ date: b.date, slot: b.slot, status: { $ne: 'cancelled' }, _id: { $ne: a._id } })) >= PER_SLOT) throw new BadRequestException('That slot is full. Please pick another time.');
    const u: any = await this.appts.findByIdAndUpdate(a._id, { $set: { request: { type: 'reschedule', date: b.date, slot: b.slot, reason: b.reason, status: 'pending', at: new Date() } }, $push: { timeline: { event: 'Reschedule requested', by: 'patient', note: `${b.date} · ${b.slot}${b.reason ? ` — ${b.reason}` : ''}`, at: new Date() } } }, { returnDocument: 'after' }).populate('doctor', 'name title').lean();
    void this.mail.appointmentRequest(u, 'reschedule');
    return publicView(u);
  }

  private async owned(ref: string, phone: string): Promise<any> {
    const a: any = await this.appts.findOne({ ref: String(ref ?? '').trim().toUpperCase() }).populate('doctor', 'name').lean();
    if (!a || digits(a.phone) !== digits(phone)) throw new NotFoundException('No booking found for that reference and phone');
    return a;
  }
}

@Controller('admin/appointments')
@UseGuards(AdminGuard)
@Perm('appointments')
export class AdminAppointmentsController {
  constructor(
    @InjectModel('Appointment') private readonly appts: Model<any>,
    @InjectModel('Coupon') private readonly coupons: Model<any>,
    private readonly mail: MailService,
  ) {}

  @Get()
  list(@Query('q') q?: string, @Query('status') status?: string, @Query('view') view?: string) {
    const f: Record<string, any> = {};
    if (status) f.status = status;
    if (view === 'closed') f.closed = true;
    else if (view === 'open') f.closed = { $ne: true };
    else if (view === 'requests') f['request.status'] = 'pending';
    if (q) { const re = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }; f.$or = [{ name: re }, { phone: re }, { email: re }, { ref: re }, { concern: re }]; }
    return this.appts.find(f).populate('doctor', 'name').sort({ date: -1, slot: 1 }).limit(500).lean();
  }

  /** Counts for the sidebar badge and the dashboard. */
  @Get('summary')
  async summary() {
    const [fresh, todayCount, requests] = await Promise.all([this.appts.countDocuments({ status: 'new' }), this.appts.countDocuments({ date: today(), status: { $in: ['new', 'confirmed'] } }), this.appts.countDocuments({ 'request.status': 'pending' })]);
    return { new: fresh, today: todayCount, requests };
  }

  @Get(':id')
  async one(@Param('id') id: string) {
    const a = await this.appts.findById(id).populate('doctor', 'name').lean();
    if (!a) throw new NotFoundException();
    return a;
  }

  @Patch(':id')
  async edit(@Param('id') id: string, @Body({ schema: patchSchema }) b: z.infer<typeof patchSchema>) {
    const before: any = await this.appts.findById(id).lean();
    if (!before) throw new NotFoundException();
    const { requestDecision, ...rest } = b;
    const set: Record<string, any> = { ...rest };
    if ('doctor' in b) set.doctor = b.doctor || undefined;
    const events: { event: string; note?: string }[] = [];
    const unset: Record<string, 1> = {};

    if (requestDecision) {
      const r = before.request;
      if (!r?.status || r.status !== 'pending') throw new BadRequestException('There is no pending reschedule request');
      if (requestDecision === 'approve') {
        if ((await this.appts.countDocuments({ date: r.date, slot: r.slot, status: { $ne: 'cancelled' }, _id: { $ne: before._id } })) >= PER_SLOT) throw new BadRequestException('That slot is now full. Pick another time in the date/time fields instead.');
        set.date = r.date; set.slot = r.slot; set['request.status'] = 'approved';
        events.push({ event: 'Reschedule approved', note: `${r.date} · ${r.slot}` });
      } else { set['request.status'] = 'rejected'; events.push({ event: 'Reschedule declined' }); }
    } else if ((b.date !== undefined && b.date !== before.date) || (b.slot !== undefined && b.slot !== before.slot)) {
      events.push({ event: 'Rescheduled by clinic', note: `${b.date ?? before.date} · ${b.slot ?? before.slot}` });
      if (before.request?.status === 'pending') set['request.status'] = 'approved'; // admin chose a time themselves; the request is settled
    }
    if (b.status && b.status !== before.status) events.push({ event: b.status === 'confirmed' ? 'Confirmed' : b.status === 'completed' ? 'Completed' : b.status === 'cancelled' ? 'Cancelled by clinic' : 'Marked new' });
    if (b.meetingLink !== undefined && b.meetingLink !== (before.meetingLink ?? '')) { events.push({ event: b.meetingLink ? 'Meeting link added' : 'Meeting link removed', note: b.meetingLink || undefined }); if (!b.meetingLink) { unset.meetingLink = 1; delete set.meetingLink; } }
    if (b.closed !== undefined && b.closed !== !!before.closed) { events.push({ event: b.closed ? 'Inquiry closed' : 'Inquiry reopened' }); set.closedAt = b.closed ? new Date() : undefined; }
    if (b.adminNote !== undefined && b.adminNote !== (before.adminNote ?? '')) events.push({ event: 'Note to patient updated', note: b.adminNote });

    const update: Record<string, any> = { $set: set };
    if (Object.keys(unset).length) update.$unset = unset;
    if (events.length) update.$push = { timeline: { $each: events.map((e) => ({ ...e, by: 'clinic', at: new Date() })) } };
    const a: any = await this.appts.findByIdAndUpdate(id, update, { returnDocument: 'after' }).populate('doctor', 'name title').lean();
    if (requestDecision) void this.mail.rescheduleDecision(a, requestDecision === 'approve');
    else void this.mail.appointmentUpdated(a, before);
    return a;
  }

  /** Issue a one-time personal coupon that only this patient's email can use. */
  @Post(':id/coupon')
  async issueCoupon(@Param('id') id: string, @Body({ schema: couponSchema }) b: z.infer<typeof couponSchema>) {
    const a: any = await this.appts.findById(id).lean();
    if (!a) throw new NotFoundException();
    if (b.type === 'percent' && b.value > 100) throw new BadRequestException('Percent cannot exceed 100');
    let code = '';
    for (let i = 0; i < 5; i++) {
      code = `GOPAL-${String(randomInt(0, 1e6)).padStart(6, '0')}`;
      if (!(await this.coupons.exists({ code }))) break;
    }
    const c: any = await this.coupons.create({ code, type: b.type, value: b.value, minOrder: b.minOrder, maxDiscount: b.maxDiscount, usageLimit: 1, expiresAt: new Date(Date.now() + b.validDays * 864e5), forEmail: a.email, appointment: a.ref });
    await this.appts.updateOne({ _id: id }, { $set: { coupon: c.code }, $push: { timeline: { event: 'Coupon issued', by: 'clinic', note: c.code, at: new Date() } } });
    void this.mail.couponIssued(a, c.toObject());
    return { code: c.code, expiresAt: c.expiresAt };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const d = await this.appts.findByIdAndDelete(id);
    if (!d) throw new NotFoundException();
    return { deleted: true };
  }
}
