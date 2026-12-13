import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

export const PERM_KEY = 'perm';
/** Marks which admin module a route belongs to. The store has a single role, the owner, who can use every module. */
export const Perm = (module: string) => SetMetadata(PERM_KEY, module);

function bearer(req: any): string | null {
  const h: string = req.headers?.authorization ?? '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

/** Any signed-in user (customers included). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const token = bearer(req);
    if (!token) throw new UnauthorizedException();
    try {
      req.user = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }
}

/** Owner (role 'admin') only. Loads the user from the DB each request so a disabled account loses access at once. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @InjectModel('User') private readonly users: Model<any>,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const token = bearer(req);
    if (!token) throw new UnauthorizedException();
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException();
    }
    const user = await this.users.findById(payload.sub).lean();
    if (!user || !user.active || user.role !== 'admin') throw new ForbiddenException();
    req.user = { sub: String(user._id), role: user.role, email: user.email };

    return true;
  }
}
