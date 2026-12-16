import './env.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule, ObserveInstrument } from './app.module.js';
import { UPLOAD_DIR } from './admin/misc.controller.js';

async function bootstrap() {
  for (const k of ['JWT_SECRET', 'SETTINGS_ENC_KEY']) {
    if (!process.env[k]) throw new Error(`${k} is missing. Run "pnpm --filter backend setup:env" to generate backend/.env`);
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
    rawBody: true, // Cashfree webhook signature needs the exact bytes
  });
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3002').split(',').map((s) => s.trim());
  app.enableCors({ origin: origins, credentials: true });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads', maxAge: '7d' });
  app.disable('x-powered-by');
  app.use((_req: any, res: any, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // product images are loaded from the storefront
    next();
  });
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
