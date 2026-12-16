import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuditInterceptor } from './audit.interceptor.js';
import { BlogController, CategoriesController, ConcernsController, CouponsController, DiseasesController, DoctorsController } from './crud.js';
import { AdminAnalyticsController } from '../analytics/analytics.controller.js';
import { AdminAppointmentsController } from '../appointments/appointments.controller.js';
import { AdminMiscController } from './misc.controller.js';
import { AdminOrdersController } from './orders.controller.js';
import { AdminProductsController } from './products.controller.js';
import { OrdersModule } from '../orders/orders.module.js';

@Module({
  imports: [OrdersModule],
  controllers: [AdminProductsController, AdminOrdersController, AdminMiscController, CategoriesController, ConcernsController, CouponsController, BlogController, DiseasesController, DoctorsController, AdminAppointmentsController, AdminAnalyticsController],
  providers: [{ provide: APP_INTERCEPTOR, useClass: AuditInterceptor }],
})
export class AdminModule {}
