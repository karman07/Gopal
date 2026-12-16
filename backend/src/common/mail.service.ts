import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { SettingsService } from './settings.service.js';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const rs = (n: number) => `₹${Math.round(n ?? 0).toLocaleString('en-IN')}`;

/** Sends transactional email through Resend (https://resend.com). Without RESEND_API_KEY it only logs. */
@Injectable()
export class MailService {
  private readonly log = new Logger('Mail');

  constructor(
    @InjectModel('User') private readonly users: Model<any>,
    private readonly settings: SettingsService,
  ) {}

  async send(to: string | string[], subject: string, html: string) {
    const list = [...new Set([to].flat().map((e) => e?.trim().toLowerCase()).filter(Boolean))];
    if (!list.length) return false;
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      this.log.warn(`RESEND_API_KEY not set: skipped "${subject}" to ${list.join(', ')}`);
      return false;
    }
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.MAIL_FROM || 'Gopal Ayurvedic Center <onboarding@resend.dev>', to: list, subject, html }),
      });
      if (!r.ok) {
        this.log.error(`Resend ${r.status}: ${(await r.text()).slice(0, 300)}`);
        return false;
      }
      return true;
    } catch (e) {
      this.log.error(`Resend failed: ${(e as Error).message}`);
      return false;
    }
  }

  /** Owner addresses, plus ADMIN_NOTIFY_EMAILS and the store contact email. */
  async adminRecipients() {
    const admins = await this.users.find({ role: 'admin', email: { $exists: true, $ne: '' } }).select('email').lean();
    const store: any = await this.settings.get('store').catch(() => ({}));
    const integ: any = await this.settings.get('integrations').catch(() => ({}));
    const extra = `${process.env.ADMIN_NOTIFY_EMAILS ?? ''},${integ?.notifyEmails ?? ''}`.split(/[,;\s]+/);
    return [...new Set([...admins.map((a: any) => a.email), ...extra, store?.email].map((e) => String(e ?? '').trim().toLowerCase()).filter((e) => e.includes('@') && !e.endsWith('.example') && !e.endsWith('.local')))];
  }

  /** Contact-form message: to admins (reply-to the sender is in the body) and a copy to the sender. */
  async contactMessage(m: { name: string; email: string; phone?: string; message: string }) {
    const admins = await this.adminRecipients();
    const body = `<p><b>${esc(m.name)}</b> &lt;${esc(m.email)}&gt;${m.phone ? ` · ${esc(m.phone)}` : ''}</p><p style="white-space:pre-wrap;border-left:3px solid #c9a24b;padding-left:12px">${esc(m.message)}</p>`;
    const [a, b] = await Promise.all([
      admins.length ? this.send(admins, `Website message from ${m.name}`, this.layout('New message', body)) : false,
      this.send(m.email, 'We received your message', this.layout(`Thank you, ${esc(m.name)}`, `<p>We have received your message and will reply by email soon.</p>${body}`)),
    ]);
    return a || b;
  }

  private apptCard(a: any) {
    const modes: Record<string, string> = { phone: 'Phone call', video: 'Video call', clinic: 'Visit the clinic' };
    const d = new Date(`${a.date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const row = (k: string, v: unknown) => (v ? `<tr><td style="padding:6px 12px 6px 0;color:#6b7a6e">${k}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>` : '');
    return `<table style="border-collapse:collapse">${row('Reference', a.ref)}${row('Date', d)}${row('Time', a.slot)}${row('Mode', modes[a.mode] ?? a.mode)}${row('Doctor', a.doctor?.name)}${a.meetingLink ? `<tr><td style="padding:6px 12px 6px 0;color:#6b7a6e">Meeting link</td><td style="padding:6px 0"><a href="${esc(a.meetingLink)}">${esc(a.meetingLink)}</a></td></tr>` : ''}${row('Concern', a.concern)}${row('Patient', `${a.name}${a.age ? `, ${a.age} yrs` : ''}${a.gender ? `, ${a.gender}` : ''}`)}${row('Phone', a.phone)}${row('Email', a.email)}</table>${a.notes ? `<p style="margin:14px 0 4px"><b>Notes from patient</b></p><p style="white-space:pre-wrap;border-left:3px solid #c9a24b;padding-left:12px;margin:0">${esc(a.notes)}</p>` : ''}`;
  }

  /** New appointment: confirmation to the patient and an alert to every admin. Never throws. */
  async appointmentBooked(a: any) {
    try {
      const admins = await this.adminRecipients();
      const card = this.apptCard(a);
      await Promise.all([
        admins.length ? this.send(admins, `New consultation request ${a.ref}: ${a.name}`, this.layout('New appointment request', `<p>A patient has booked a consultation. Open the admin panel to confirm it.</p>${card}`)) : false,
        this.send(a.email, `We received your consultation request (${a.ref})`, this.layout(`Thank you, ${esc(a.name)}`, `<p>We have received your request. Our team will confirm your appointment shortly. Keep this reference to track it.</p>${card}`)),
      ]);
    } catch (e) {
      this.log.error(`appointmentBooked: ${(e as Error).message}`);
    }
  }

  /** Anything the patient should know changed (status, time, doctor, meeting link): tell them. Never throws. */
  async appointmentUpdated(a: any, before: any) {
    try {
      const moved = a.date !== before.date || a.slot !== before.slot;
      const linkChanged = (a.meetingLink ?? '') !== (before.meetingLink ?? '');
      const doctorChanged = String(a.doctor?._id ?? a.doctor ?? '') !== String(before.doctor?._id ?? before.doctor ?? '');
      const lines: string[] = [];
      if (a.status === 'cancelled' && before.status !== 'cancelled') lines.push('Your appointment has been cancelled. Please book again or contact us if this is unexpected.');
      else if (a.status === 'completed' && before.status !== 'completed') lines.push('Thank you for consulting with us. We hope you feel better soon.');
      else {
        if (a.status === 'confirmed' && before.status !== 'confirmed') lines.push('Your appointment is confirmed.');
        if (moved) lines.push('Your appointment has been rescheduled. The new date and time are below.');
        if (linkChanged && a.meetingLink) lines.push('Your meeting link is ready. Please join at the scheduled time using the link below.');
        if (doctorChanged && a.doctor?.name) lines.push(`Your consultation is now with ${esc(a.doctor.name)}.`);
      }
      if (!lines.length) return;
      await this.send(a.email, `Appointment ${a.status === 'new' ? 'updated' : a.status} (${a.ref})`, this.layout('Appointment update', `${lines.map((l) => `<p>${l}</p>`).join('')}${a.adminNote ? `<p><i>${esc(a.adminNote)}</i></p>` : ''}${this.apptCard(a)}`));
    } catch (e) {
      this.log.error(`appointmentUpdated: ${(e as Error).message}`);
    }
  }

  /** Patient asked to reschedule or cancelled: alert every admin. Never throws. */
  async appointmentRequest(a: any, kind: 'reschedule' | 'cancelled') {
    try {
      const admins = await this.adminRecipients();
      if (!admins.length) return;
      const msg = kind === 'cancelled'
        ? `<p><b>${esc(a.name)}</b> cancelled this appointment.</p>`
        : `<p><b>${esc(a.name)}</b> asked to move this appointment to <b>${esc(a.request?.date)} · ${esc(a.request?.slot)}</b>.${a.request?.reason ? ` Reason: ${esc(a.request.reason)}` : ''} Open the admin panel to approve or reject.</p>`;
      await this.send(admins, `${kind === 'cancelled' ? 'Cancelled' : 'Reschedule request'}: ${a.ref} (${a.name})`, this.layout(kind === 'cancelled' ? 'Appointment cancelled by patient' : 'Reschedule request', `${msg}${this.apptCard(a)}`));
    } catch (e) {
      this.log.error(`appointmentRequest: ${(e as Error).message}`);
    }
  }

  /** Reschedule request decided: tell the patient. Never throws. */
  async rescheduleDecision(a: any, approved: boolean) {
    try {
      const line = approved ? 'Your reschedule request was approved. Your new date and time are below.' : 'We could not move your appointment to the requested time, so it stays as below. Please contact us if you need a different time.';
      await this.send(a.email, `Reschedule ${approved ? 'approved' : 'declined'} (${a.ref})`, this.layout('Reschedule update', `<p>${line}</p>${a.adminNote ? `<p><i>${esc(a.adminNote)}</i></p>` : ''}${this.apptCard(a)}`));
    } catch (e) {
      this.log.error(`rescheduleDecision: ${(e as Error).message}`);
    }
  }

  /** A personal coupon issued to a patient. Never throws. */
  async couponIssued(a: any, c: any) {
    try {
      const off = c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`;
      const exp = c.expiresAt ? ` Valid until ${new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.` : '';
      await this.send(a.email, `A gift for you from Gopal Ayurvedic Center`, this.layout(`Hello ${esc(a.name)}`, `<p>As a thank you, here is a personal coupon for ${off}${c.minOrder ? ` on orders above ₹${c.minOrder}` : ''}.${exp}</p><p style="font-size:24px;letter-spacing:.12em;text-align:center;border:2px dashed #c9a24b;padding:14px;border-radius:10px"><b>${esc(c.code)}</b></p><p>Enter it at checkout. It works only with this email address.</p>`));
    } catch (e) {
      this.log.error(`couponIssued: ${(e as Error).message}`);
    }
  }

  /** Order moved to a new stage (or tracking was added): tell the customer in plain words. Never throws. */
  async orderStatusChanged(order: any, before?: { status?: string; carrier?: string; number?: string }) {
    try {
      const o = order.toObject ? order.toObject() : order;
      const to = o.address?.email;
      if (!to) return;
      const trk = o.tracking ?? {};
      const trackingLine = trk.number ? `<p>Tracking: <b>${esc(trk.carrier || 'Courier')}</b> ${esc(trk.number)}</p>` : '';
      const statusChanged = !before || before.status !== o.status;
      const trackingChanged = !!before && ((before.number ?? '') !== (trk.number ?? '') || (before.carrier ?? '') !== (trk.carrier ?? ''));
      const lines: Record<string, [string, string]> = {
        packed: ['Your order is packed', 'Good news! Your order has been packed and will be handed to the courier soon.'],
        shipped: ['Your order is on its way', 'Your order has been shipped. You can use the tracking details below to follow it.'],
        delivered: ['Your order was delivered', 'Your order has been delivered. We hope you love it. If anything is wrong, just reply to this email and we will help.'],
        cancelled: ['Your order was cancelled', 'Your order has been cancelled. If you paid online, any refund will reach your account in a few working days. If this was a surprise, please contact us.'],
        refunded: ['Your refund has been started', 'Your order was cancelled and your refund has been started. It usually reaches your account in 5 to 7 working days.'],
      };
      let subject: string;
      let heading: string;
      let text: string;
      if (statusChanged && lines[o.status]) {
        [heading, text] = lines[o.status];
        subject = `${heading} (${o.number})`;
      } else if (trackingChanged && trk.number) {
        heading = 'Tracking details updated';
        text = 'We have added tracking details for your order.';
        subject = `${heading} (${o.number})`;
      } else return;
      await this.send(to, subject, this.layout(heading, `<p>Hello ${esc(o.address?.name)},</p><p>${text}</p>${trackingLine}<p style="color:#6b7a6e">Order <b>${esc(o.number)}</b> · ${rs(o.total)}</p>${this.summary(o)}`));
    } catch (e) {
      this.log.error(`orderStatusChanged: ${(e as Error).message}`);
    }
  }

  /** Six-digit code to confirm that an email address really belongs to the customer. */
  async emailVerification(email: string, name: string | undefined, code: string) {
    return this.send(email, `Your Gopal verification code: ${code}`, this.layout('Verify your email', `<p>Hello${name ? ` ${esc(name)}` : ''},</p><p>Use this code to verify your email address. It works for 10 minutes.</p><p style="font-size:30px;letter-spacing:.3em;text-align:center;border:2px dashed #c9a24b;padding:14px;border-radius:10px"><b>${esc(code)}</b></p><p style="color:#6b7a6e">If you did not ask for this, you can ignore this email.</p>`));
  }

  private layout(title: string, body: string) {
    return `<div style="background:#f6f1e7;padding:24px;font-family:Georgia,serif;color:#1f3a2b"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e6dfcf;border-radius:14px;overflow:hidden"><div style="background:#1f3a2b;color:#f6f1e7;padding:18px 24px;font-size:20px;letter-spacing:.04em">Gopal Ayurvedic Center</div><div style="padding:24px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6"><h2 style="font-family:Georgia,serif;font-weight:400;margin:0 0 12px">${title}</h2>${body}</div></div><p style="text-align:center;font:11px Arial;color:#8a8a7a;margin-top:12px">Traditional Ayurvedic products. Not intended to diagnose, treat or cure any disease.</p></div>`;
  }

  private summary(o: any) {
    const rows = (o.items ?? []).map((i: any) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eee">${esc(i.name)} (${esc(i.packLabel)}) × ${i.qty}</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">${rs(i.price * i.qty)}</td></tr>`).join('');
    const a = o.address ?? {};
    return `<table style="width:100%;border-collapse:collapse">${rows}
<tr><td style="padding-top:8px">Subtotal</td><td style="text-align:right;padding-top:8px">${rs(o.subtotal)}</td></tr>
${o.discount ? `<tr><td>Discount${o.coupon ? ` (${esc(o.coupon)})` : ''}</td><td style="text-align:right">− ${rs(o.discount)}</td></tr>` : ''}
<tr><td>Delivery</td><td style="text-align:right">${o.delivery ? rs(o.delivery) : 'Free'}</td></tr>
<tr><td style="font-weight:bold;padding-top:6px">Total</td><td style="text-align:right;font-weight:bold;padding-top:6px">${rs(o.total)}</td></tr></table>
<p style="margin:16px 0 4px"><b>Deliver to</b></p><p style="margin:0">${esc(a.name)}<br>${[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).map(esc).join(', ')}<br>Phone: ${esc(a.phone)}${a.email ? `<br>Email: ${esc(a.email)}` : ''}</p>`;
  }

  /** Order received: one mail to the customer and one to every admin. Never throws. */
  async orderReceived(order: any) {
    try {
      const o = order.toObject ? order.toObject() : order;
      const sum = this.summary(o);
      const paid = o.payment?.status === 'paid';
      const jobs: Promise<boolean>[] = [];
      if (o.address?.email) {
        jobs.push(this.send(o.address.email, `Order ${o.number} received`, this.layout(`Thank you, ${esc(o.address.name)}`,
          `<p>Thank you for your order <b>${esc(o.number)}</b>${paid ? '. Your payment was received' : ''}. We are getting it ready and you will get another email when it ships. You can follow its progress any time under My orders.</p>${sum}`)));
      }
      const admins = await this.adminRecipients();
      if (admins.length) {
        jobs.push(this.send(admins, `New order ${o.number} · ${rs(o.total)}`, this.layout(`New order ${esc(o.number)}`,
          `<p>${esc(o.address?.name)} placed an order worth <b>${rs(o.total)}</b> (${paid ? 'paid online' : 'payment not yet received'}).</p>${sum}<p style="margin-top:16px">Open the admin panel &rarr; Orders to process it.</p>`)));
      }
      await Promise.all(jobs);
    } catch (e) {
      this.log.error(`orderReceived failed: ${(e as Error).message}`);
    }
  }
}
