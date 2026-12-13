import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { MODEL_DEFS } from './models.js';
import { AdminGuard, AuthGuard } from './guards.js';
import { SettingsService } from './settings.service.js';
import { GeoService } from './geo.service.js';
import { MailService } from './mail.service.js';
import { PricingService } from './pricing.service.js';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature(MODEL_DEFS),
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: '30d' } }),
    }),
  ],
  providers: [AuthGuard, AdminGuard, SettingsService, PricingService, MailService, GeoService],
  exports: [MongooseModule, AuthGuard, AdminGuard, SettingsService, PricingService, MailService, GeoService],
})
export class CommonModule {}
