import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { SettingsService } from './settings.service.js';

/** Default list prices in USD per 1 million tokens. Editable in the admin panel because providers change them. */
export const DEFAULT_PRICES: Record<string, { input: number; output: number }> = {
  'gemini-2.5-flash': { input: 0.3, output: 2.5 },
  'gemini-2.5-flash-lite': { input: 0.1, output: 0.4 },
  'gemini-2.5-pro': { input: 1.25, output: 10 },
};
export const chatModel = () => process.env.GEMINI_CHAT_MODEL ?? 'gemini-2.5-flash';

export interface GeminiUsage { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; totalTokenCount?: number }

@Injectable()
export class AiUsageService {
  constructor(
    @InjectModel('AiUsage') readonly usage: Model<any>,
    private readonly settings: SettingsService,
  ) {}

  /** The Gemini key to use: the one saved in the admin Settings, else GEMINI_API_KEY from .env. */
  async geminiKey(decryptFn: (v: string) => string): Promise<string | undefined> {
    const secrets: any = await this.settings.get('secrets');
    return secrets.gemini ? decryptFn(secrets.gemini) : process.env.GEMINI_API_KEY || undefined;
  }

  async config() {
    const c: any = await this.settings.get('ai');
    return { chatPerHour: Number(c.chatPerHour) || 0, chatPerDay: Number(c.chatPerDay) || 0, usdToInr: Number(c.usdToInr) || 88, prices: { ...DEFAULT_PRICES, ...(c.prices ?? {}) } as Record<string, { input: number; output: number }> };
  }

  cost(prices: Record<string, { input: number; output: number }>, model: string, promptTokens: number, outputTokens: number) {
    const p = prices[model] ?? prices['gemini-2.5-flash'];
    return (promptTokens * p.input + outputTokens * p.output) / 1_000_000;
  }

  /** Stores the token counts Gemini reported for one call. Never throws. */
  async record(kind: 'customer_chat' | 'admin_assistant', model: string, u: GeminiUsage | undefined, user?: string) {
    try {
      if (!u) return;
      const cfg = await this.config();
      const prompt = u.promptTokenCount ?? 0;
      const thinking = u.thoughtsTokenCount ?? 0;
      const output = (u.candidatesTokenCount ?? 0) + thinking; // thinking tokens are billed at the output rate
      await this.usage.create({ kind, model, user, promptTokens: prompt, outputTokens: output, thinkingTokens: thinking, totalTokens: u.totalTokenCount ?? prompt + output, costUsd: this.cost(cfg.prices, model, prompt, output) });
    } catch {
      // usage tracking must never break a reply
    }
  }
}
