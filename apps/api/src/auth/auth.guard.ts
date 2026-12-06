import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { UserRole } from '@icutz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { ROLES_KEY, type AuthenticatedUser } from './roles.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token.');
    }

    const token = header.slice(7).trim();
    let payload: { sub: string; email: string; role: UserRole; tokenVersion: number };
    try {
      payload = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired session token.');
    }

    // Immediate session invalidation check via Redis cache + DB fallback
    const cachedVersion = await this.redis.getUserTokenVersion(payload.sub);
    if (cachedVersion !== null && cachedVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Session has been revoked.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, status: true, role: true, tokenVersion: true, email: true },
    });

    if (!user || user.status === 'SUSPENDED' || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Account suspended or session invalidated.');
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(user.role as UserRole)) {
      throw new ForbiddenException('Insufficient role permissions.');
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      tokenVersion: user.tokenVersion,
    } satisfies AuthenticatedUser;

    return true;
  }
}
