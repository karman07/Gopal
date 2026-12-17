import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthController } from './auth/auth.controller.js';
import { CommonModule } from './common/common.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { AnalyticsController } from './analytics/analytics.controller.js';
import { AppointmentsController } from './appointments/appointments.controller.js';
import { ChatController } from './store/chat.controller.js';
import { StoreController } from './store/store.controller.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Reports to NestJS Observe only once OBSERVE_APP_KEY is set (see .env).
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    MongooseModule.forRootAsync({
      useFactory: () => ({ uri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/gopal' }),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    CommonModule,
    OrdersModule,
    AdminModule,
  ],
  controllers: [AppController, AuthController, StoreController, ChatController, AppointmentsController, AnalyticsController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
