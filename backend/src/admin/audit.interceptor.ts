import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { catchError, tap, throwError } from 'rxjs';

const SECRET_KEYS = /pass|token|secret|apikey|key/i;
const redact = (v: any, depth = 0): any => {
  if (v == null || typeof v !== 'object' || depth > 3) return v;
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => redact(x, depth + 1));
  return Object.fromEntries(Object.entries(v).map(([k, val]) => [k, SECRET_KEYS.test(k) ? '[redacted]' : redact(val, depth + 1)]));
};

/** Records every state-changing admin request (who, what, result). */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(@InjectModel('AuditLog') private readonly log: Model<any>) {}

  intercept(ctx: ExecutionContext, next: CallHandler) {
    const req = ctx.switchToHttp().getRequest();
    const res = ctx.switchToHttp().getResponse();
    const path: string = req.originalUrl ?? req.url ?? '';
    if (req.method === 'GET' || !path.startsWith('/admin')) return next.handle();
    const write = (status: number) =>
      this.log.create({ user: req.user?.sub, email: req.user?.email, method: req.method, path, body: redact(req.body), status }).catch(() => undefined);
    return next.handle().pipe(
      tap(() => void write(res.statusCode)),
      catchError((err) => {
        void write(err?.status ?? 500);
        return throwError(() => err);
      }),
    );
  }
}
