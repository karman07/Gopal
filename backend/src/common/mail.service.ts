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
    const modes: Record<string, string> = { phone: 'Phone call', video: 'Video call', whatsapp: 'WhatsApp chat', clinic: 'Visit the clinic' };
    const d = new Date(`${a.date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const row = (k: string, v: unknown) => (v ? `<tr><td style="padding:6px 12px 6px 0;color:#6b7a6e">${k}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>` : '');
    return `<table style="border-collapse:collapse">${row('Reference', a.ref)}${row('Date', d)}${row('Time', a.slot)}${row('Mode', modes[a.mode] ?? a.mode)}${row('Doctor', a.doctor?.name)}${row('Concern', a.concern)}${row('Patient', `${a.name}${a.age ? `, ${a.age} yrs` : ''}${a.gender ? `, ${a.gender}` : ''}`)}${row('Phone', a.phone)}${row('Email', a.email)}</table>${a.notes ? `<p style="margin:14px 0 4px"><b>Notes from patient</b></p><p style="white-space:pre-wrap;border-left:3px solid #c9a24b;padding-left:12px;margin:0">${esc(a.notes)}</p>` : ''}`;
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

  /** Status or schedule changed by the admin: tell the patient. Never throws. */
  async appointmentUpdated(a: any, before: any) {
    try {
      const moved = a.date !== before.date || a.slot !== before.slot;
      const line = a.status === 'cancelled' ? 'Your appointment has been cancelled. Please book again or contact us if this is unexpected.'
        : a.status === 'confirmed' ? `Your appointment is confirmed${moved ? ' (the time has changed)' : ''}.`
        : a.status === 'completed' ? 'Thank you for consulting with us. We hope you feel better soon.'
        : moved ? 'Your appointment time has been changed.' : null;
      if (!line) return;
      await this.send(a.email, `Appointment ${a.status === 'new' ? 'updated' : a.status} (${a.ref})`, this.layout('Appointment update', `<p>${line}</p>${a.adminNote ? `<p><i>${esc(a.adminNote)}</i></p>` : ''}${this.apptCard(a)}`));
    } catch (e) {
      this.log.error(`appointmentUpdated: ${(e as Error).message}`);
    }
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
          `<p>We have received your order <b>${esc(o.number)}</b>${paid ? ' and your payment' : ''}. ${paid ? '' : 'We will contact you shortly to confirm the order and payment details. '}You will get another email when it ships.</p>${sum}`)));
      }
      const admins = await this.adminRecipients();
      if (admins.length) {
        jobs.push(this.send(admins, `New order ${o.number} · ${rs(o.total)}`, this.layout(`New order ${esc(o.number)}`,
          `<p>${esc(o.address?.name)} placed an order worth <b>${rs(o.total)}</b> (${paid ? 'paid online' : 'awaiting confirmation'}).</p>${sum}<p style="margin-top:16px">Open the admin panel &rarr; Orders to process it.</p>`)));
      }
      await Promise.all(jobs);
    } catch (e) {
      this.log.error(`orderReceived failed: ${(e as Error).message}`);
    }
  }
}
