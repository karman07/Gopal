import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { MODEL_DEFS } from './models.js';
import { AdminGuard, AuthGuard } from './guards.js';
import { SettingsService } from './settings.service.js';
import { GeoService } from './geo.service.js';
import { MailService } from './mail.service.js';
import { AiUsageService } from './ai-usage.service.js';
import { PricingService } from './pricing.service.js';
import { SiteKnowledgeService } from './site-knowledge.service.js';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature(MODEL_DEFS),
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '30d' } }),
    }),
  ],
  providers: [AuthGuard, AdminGuard, AiUsageService, SettingsService, PricingService, MailService, GeoService, SiteKnowledgeService],
  exports: [MongooseModule, AuthGuard, AdminGuard, AiUsageService, SettingsService, PricingService, MailService, GeoService, SiteKnowledgeService],
})
export class CommonModule {}
