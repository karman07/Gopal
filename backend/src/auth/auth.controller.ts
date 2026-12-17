import { Body, Controller, Get, HttpCode, Param, Patch, Post, Req, UnauthorizedException, UseGuards, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Throttle } from '@nestjs/throttler';
import type { Model } from 'mongoose';
import { z } from 'zod';
import { AuthGuard } from '../common/guards.js';
import { MailService } from '../common/mail.service.js';
import { randomCode, sha256, verifyPassword } from '../common/security.js';

// Indian numbers are stored as 10 digits (as before); other countries as +<country code><number>.
const phoneSchema = z.string().regex(/^([6-9]\d{9}|\+(?!91)[1-9]\d{7,14})$/, 'Enter a valid mobile number');
const otpRequest = z.object({ phone: phoneSchema });
const otpVerify = z.object({ phone: phoneSchema, code: z.string().length(6) });
const adminLogin = z.object({ email: z.email(), password: z.string().min(1) });
const addressSchema = z.object({
  _id: z.string().optional(),
  label: z.string().max(30).optional(),
  name: z.string().min(1).max(80),
  phoneCode: z.string().regex(/^\+\d{1,4}$/).default('+91'),
  phone: z.string().regex(/^\d{6,14}$/, 'Enter a valid phone number'),
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1).max(80),
  state: z.string().min(1).max(80),
  country: z.string().min(1).max(80).default('India'),
  pincode: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/, 'Enter a valid postal code'),
});
const profileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  email: z.email().optional(),
  avatar: z.string().regex(/^\/uploads\/avatar-[\w-]+\.webp$/).nullable().optional(),
  addresses: z.array(addressSchema).max(10).optional(),
  dob: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal('')]).optional(),
  gender: z.enum(['female', 'male', 'other', '']).optional(),
  altPhone: z.union([z.string().trim().regex(/^[+\d][\d\s-]{7,16}$/, 'Enter a valid phone number'), z.literal('')]).optional(),
  dosha: z.enum(['vata', 'pitta', 'kapha', 'unsure', '']).optional(),
  healthConcerns: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  allergies: z.string().trim().max(400).optional(),
  emailUpdates: z.boolean().optional(),
});
const AVATAR_DIR = join(process.cwd(), 'uploads');

const firebaseLogin = z.object({ idToken: z.string().min(20).max(4096) });

const OTP_TTL_MS = 5 * 60 * 1000;

@Controller()
export class AuthController {
  constructor(
    private readonly jwt: JwtService,
    @InjectModel('User') private readonly users: Model<any>,
    @InjectModel('Otp') private readonly otps: Model<any>,
    private readonly mail: MailService,
  ) {}

  /**
   * No SMS provider is wired up yet. When OTP_DEV_ECHO=true (the default outside production)
   * the code is logged on the server and returned as `devCode`, so sign-in can be tested.
   * Plug a real SMS sender in here before going live.
   */
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  @Post('auth/otp/request')
  @HttpCode(200)
  async requestOtp(@Body({ schema: otpRequest }) body: z.infer<typeof otpRequest>) {
    const code = randomCode(6);
    await this.otps.deleteMany({ phone: body.phone });
    await this.otps.create({ phone: body.phone, codeHash: sha256(`${body.phone}:${code}`), expiresAt: new Date(Date.now() + OTP_TTL_MS) });
    const echo = (process.env.OTP_DEV_ECHO ?? (process.env.NODE_ENV === 'production' ? 'false' : 'true')) === 'true';
    if (echo) {
      console.log(`[otp:dev] ${body.phone} -> ${code}`);
      return { sent: true, devCode: code };
    }
    if (!process.env.SMS_PROVIDER) throw new BadRequestException('SMS provider is not configured');
    return { sent: true };
  }

  /**
   * Firebase phone auth: the browser sends the SMS and confirms the code with Firebase, then posts the
   * resulting ID token here. Verified server-side through Google's identitytoolkit lookup (needs only
   * the project's web API key, no service account), so a forged or other-project token is rejected.
   */
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  @Post('auth/firebase')
  @HttpCode(200)
  async firebaseSignIn(@Body({ schema: firebaseLogin }) body: z.infer<typeof firebaseLogin>) {
    const apiKey = process.env.FIREBASE_API_KEY;
    if (!apiKey) throw new BadRequestException('Firebase sign-in is not configured');
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: body.idToken }),
    });
    if (!res.ok) throw new UnauthorizedException('Invalid or expired sign-in. Please try again.');
    const info: any = await res.json();
    const full: string | undefined = info?.users?.[0]?.phoneNumber;
    const m = /^\+(\d{8,15})$/.exec(full ?? '');
    if (!m) throw new UnauthorizedException('Could not read the verified phone number');
    const phone = /^91[6-9]\d{9}$/.test(m[1]) ? m[1].slice(2) : `+${m[1]}`;
    let user = await this.users.findOne({ phone });
    if (user && !user.active) throw new UnauthorizedException('Account disabled');
    user ??= await this.users.create({ phone, role: 'customer', phoneVerified: true });
    return { token: await this.jwt.signAsync({ sub: String(user._id), role: user.role }), user: this.publicUser(user) };
  }

  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  @Post('auth/otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body({ schema: otpVerify }) body: z.infer<typeof otpVerify>) {
    const otp = await this.otps.findOne({ phone: body.phone });
    if (!otp || otp.expiresAt < new Date()) throw new UnauthorizedException('Code expired. Request a new one.');
    if (otp.attempts >= 5) throw new UnauthorizedException('Too many attempts. Request a new code.');
    if (otp.codeHash !== sha256(`${body.phone}:${body.code}`)) {
      await this.otps.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
      throw new UnauthorizedException('Incorrect code');
    }
    await this.otps.deleteMany({ phone: body.phone });
    let user = await this.users.findOne({ phone: body.phone });
    if (user && !user.active) throw new UnauthorizedException('Account disabled');
    user ??= await this.users.create({ phone: body.phone, role: 'customer', phoneVerified: true });
    return { token: await this.jwt.signAsync({ sub: String(user._id), role: user.role }), user: this.publicUser(user) };
  }

  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  @Post('auth/admin/login')
  @HttpCode(200)
  async adminLogin(@Body({ schema: adminLogin }) body: z.infer<typeof adminLogin>) {
    const user = await this.users.findOne({ email: body.email.toLowerCase(), role: 'admin' }).select('+passwordHash');
    const ok = user?.active && (await verifyPassword(body.password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');
    return {
      token: await this.jwt.signAsync({ sub: String(user._id), role: user.role }, { expiresIn: '12h' }),
      user: this.publicUser(user),
    };
  }

  @UseGuards(AuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    return this.publicUser(await this.users.findById(req.user.sub));
  }

  @UseGuards(AuthGuard)
  @Patch('me')
  async updateMe(@Req() req: any, @Body({ schema: profileSchema }) body: z.infer<typeof profileSchema>) {
    const before: any = await this.users.findById(req.user.sub).select('email').lean();
    const set: Record<string, unknown> = { ...body };
    // a changed email is unverified until the customer confirms it again
    if (body.email && body.email.toLowerCase() !== (before?.email ?? '')) { set.emailVerified = false; set.emailCodeExpires = undefined; }
    return this.publicUser(await this.users.findByIdAndUpdate(req.user.sub, { $set: set }, { returnDocument: 'after' }));
  }

  /** Emails a 6-digit code to the address on the account. */
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 4, ttl: 10 * 60 * 1000 } })
  @Post('me/email/send-code')
  @HttpCode(200)
  async sendEmailCode(@Req() req: any) {
    const user: any = await this.users.findById(req.user.sub);
    if (!user?.email) throw new BadRequestException('Add your email address first, then save it.');
    if (user.emailVerified) return { verified: true };
    const code = randomCode(6);
    user.emailCodeHash = sha256(`${user.email}:${code}`);
    user.emailCodeExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.emailCodeAttempts = 0;
    await user.save();
    const ok = await this.mail.emailVerification(user.email, user.name, code);
    if (!ok) throw new BadRequestException('We could not send the email right now. Please try again in a little while.');
    return { sent: true };
  }

  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  @Post('me/email/verify')
  @HttpCode(200)
  async verifyEmailCode(@Req() req: any, @Body({ schema: z.object({ code: z.string().length(6) }) }) body: { code: string }) {
    const user: any = await this.users.findById(req.user.sub).select('+emailCodeHash');
    if (!user?.email || !user.emailCodeHash || !user.emailCodeExpires || user.emailCodeExpires < new Date()) throw new BadRequestException('That code has expired. Please ask for a new one.');
    if ((user.emailCodeAttempts ?? 0) >= 5) throw new BadRequestException('Too many wrong tries. Please ask for a new code.');
    if (user.emailCodeHash !== sha256(`${user.email}:${body.code}`)) {
      user.emailCodeAttempts = (user.emailCodeAttempts ?? 0) + 1;
      await user.save();
      throw new BadRequestException('That code is not correct.');
    }
    user.emailVerified = true;
    user.emailCodeHash = undefined;
    user.emailCodeExpires = undefined;
    await user.save();
    return this.publicUser(user);
  }

  /** Profile picture: any signed-in user. Re-encoded as a 400px WebP square. */
  @UseGuards(AuthGuard)
  @Post('me/avatar')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 6 * 1024 * 1024 } }))
  async uploadAvatar(@Req() req: any, @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined) {
    if (!file) throw new BadRequestException('No file');
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) throw new BadRequestException('Only JPEG, PNG, WebP or AVIF images');
    await mkdir(AVATAR_DIR, { recursive: true });
    const name = `avatar-${randomUUID()}.webp`;
    await writeFile(join(AVATAR_DIR, name), await sharp(file.buffer).rotate().resize(400, 400, { fit: 'cover' }).webp({ quality: 82 }).toBuffer());
    const u = await this.users.findByIdAndUpdate(req.user.sub, { $set: { avatar: `/uploads/${name}` } }, { returnDocument: 'after' });
    return this.publicUser(u);
  }

  @UseGuards(AuthGuard)
  @Get('me/wishlist')
  async wishlist(@Req() req: any) {
    const u = await this.users.findById(req.user.sub).populate('wishlist').lean();
    return (u?.wishlist ?? []).filter((p: any) => p.visible);
  }

  @UseGuards(AuthGuard)
  @Post('me/wishlist/:productId')
  @HttpCode(200)
  async toggleWishlist(@Req() req: any, @Param('productId') productId: string) {
    const u = await this.users.findById(req.user.sub);
    const has = u.wishlist.some((id: any) => String(id) === productId);
    await this.users.updateOne({ _id: u._id }, has ? { $pull: { wishlist: productId } } : { $addToSet: { wishlist: productId } });
    return { wishlisted: !has };
  }

  private publicUser(u: any) {
    return { id: String(u._id), phone: u.phone, name: u.name, email: u.email, avatar: u.avatar, phoneVerified: u.phoneVerified !== false, role: u.role, addresses: u.addresses ?? [], isNew: !u.name, emailVerified: !!u.emailVerified, dob: u.dob ?? '', gender: u.gender ?? '', altPhone: u.altPhone ?? '', dosha: u.dosha ?? '', healthConcerns: u.healthConcerns ?? [], allergies: u.allergies ?? '', emailUpdates: u.emailUpdates !== false, memberSince: u.createdAt };
  }
}
