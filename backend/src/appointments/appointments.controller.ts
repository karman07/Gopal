import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Model } from 'mongoose';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { AdminGuard, Perm } from '../common/guards.js';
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
  mode: z.enum(['phone', 'video', 'whatsapp', 'clinic']).default('phone'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(SLOTS as [string, ...string[]]),
  doctor: z.string().optional(),
  concern: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1500).optional(),
});
const patchSchema = z.object({ status: z.enum(['new', 'confirmed', 'completed', 'cancelled']).optional(), adminNote: z.string().max(1000).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), slot: z.enum(SLOTS as [string, ...string[]]).optional(), doctor: z.string().optional() });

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
    const doc = await this.appts.create({ ...b, doctor: b.doctor || undefined, ref, user });
    const full2 = await this.appts.findById(doc._id).populate('doctor', 'name title').lean();
    void this.mail.appointmentBooked(full2); // fire-and-forget: never fails the booking
    return { ref, date: b.date, slot: b.slot };
  }

  /** Lets a patient look up their booking with the reference and phone. */
  @Throttle({ default: { limit: 10, ttl: 60 * 1000 } })
  @Get('appointments/track')
  async track(@Query('ref') ref: string, @Query('phone') phone: string) {
    const a: any = await this.appts.findOne({ ref: String(ref ?? '').toUpperCase() }).populate('doctor', 'name').lean();
    const digits = (s: string) => String(s ?? '').replace(/\D/g, '').slice(-10);
    if (!a || digits(a.phone) !== digits(phone)) throw new NotFoundException('No booking found for that reference and phone');
    return { ref: a.ref, name: a.name, date: a.date, slot: a.slot, mode: a.mode, status: a.status, doctor: a.doctor?.name };
  }
}

@Controller('admin/appointments')
@UseGuards(AdminGuard)
@Perm('appointments')
export class AdminAppointmentsController {
  constructor(
    @InjectModel('Appointment') private readonly appts: Model<any>,
    private readonly mail: MailService,
  ) {}

  @Get()
  list(@Query('q') q?: string, @Query('status') status?: string) {
    const f: Record<string, any> = {};
    if (status) f.status = status;
    if (q) { const re = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }; f.$or = [{ name: re }, { phone: re }, { email: re }, { ref: re }, { concern: re }]; }
    return this.appts.find(f).populate('doctor', 'name').sort({ date: -1, slot: 1 }).limit(500).lean();
  }

  /** Counts for the sidebar badge and the dashboard. */
  @Get('summary')
  async summary() {
    const [fresh, todayCount] = await Promise.all([this.appts.countDocuments({ status: 'new' }), this.appts.countDocuments({ date: today(), status: { $in: ['new', 'confirmed'] } })]);
    return { new: fresh, today: todayCount };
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
    const a: any = await this.appts.findByIdAndUpdate(id, { $set: { ...b, doctor: b.doctor || undefined } }, { returnDocument: 'after' }).populate('doctor', 'name title').lean();
    if ((b.status && b.status !== before.status) || b.date !== undefined || b.slot !== undefined) void this.mail.appointmentUpdated(a, before);
    return a;
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const d = await this.appts.findByIdAndDelete(id);
    if (!d) throw new NotFoundException();
    return { deleted: true };
  }
}
