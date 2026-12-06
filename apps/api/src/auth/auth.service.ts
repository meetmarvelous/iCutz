import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { normalizeNigerianPhoneE164, type UserRole } from '@icutz/shared';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
    private readonly notifications: NotificationsService,
  ) {}

  private hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private verifyPassword(password: string, stored: string): boolean {
    const [salt, expectedHex] = stored.split(':');
    if (!salt || !expectedHex) return false;
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  }

  private hashOtp(code: string): string {
    return createHash('sha256').update(code).digest('hex');
  }

  private generateSixDigitCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  async registerOrSignIn(input: {
    role: 'CLIENT' | 'BARBER';
    email: string;
    phone: string;
    password: string;
    fullName?: string;
  }) {
    const phoneE164 = normalizeNigerianPhoneE164(input.phone);
    const email = input.email.trim().toLowerCase();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { phoneE164 }] },
    });

    if (existing) {
      if (existing.status === 'SUSPENDED') {
        throw new UnauthorizedException('This account has been suspended by Admin.');
      }
      if (!this.verifyPassword(input.password, existing.passwordHash)) {
        throw new UnauthorizedException('Invalid credentials.');
      }

      if (!existing.isPhoneVerified) {
        await this.issueOtp(phoneE164, 'PHONE_VERIFY');
        return { requiresOtp: true, phoneE164 };
      }

      const accessToken = await this.issueJwt(existing.id, existing.email, existing.role as UserRole, existing.tokenVersion);
      return { requiresOtp: false, accessToken, user: { id: existing.id, role: existing.role, fullName: existing.fullName } };
    }

    const emailTaken = await this.prisma.user.findUnique({ where: { email } });
    if (emailTaken) throw new ConflictException('Email is already registered.');

    const assignedRole: UserRole = input.role === 'BARBER' ? 'BARBER_PENDING' : 'CLIENT';
    const user = await this.prisma.user.create({
      data: {
        email,
        phoneE164,
        passwordHash: this.hashPassword(input.password),
        fullName: input.fullName?.trim() || email.split('@')[0],
        role: assignedRole,
        isPhoneVerified: false,
      },
    });

    await this.redis.setUserTokenVersion(user.id, user.tokenVersion);
    await this.issueOtp(phoneE164, 'PHONE_VERIFY');

    return {
      requiresOtp: true,
      phoneE164,
      userId: user.id,
    };
  }

  private async issueOtp(identifier: string, purpose: 'PHONE_VERIFY' | 'PASSWORD_RESET') {
    const code = this.generateSixDigitCode();
    await this.prisma.otpVerification.create({
      data: {
        identifier,
        purpose,
        codeHash: this.hashOtp(code),
        expiresAt: new Date(Date.now() + 15 * 60_000),
      },
    });
    await this.notifications.sendOtp(identifier, code, purpose);
  }

  async verifyPhoneOtp(phoneRaw: string, code: string) {
    const phoneE164 = normalizeNigerianPhoneE164(phoneRaw);
    const otp = await this.prisma.otpVerification.findFirst({
      where: {
        identifier: phoneE164,
        purpose: 'PHONE_VERIFY',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp || otp.codeHash !== this.hashOtp(code)) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    const user = await this.prisma.$transaction(async (tx) => {
      await tx.otpVerification.update({
        where: { id: otp.id },
        data: { consumedAt: new Date() },
      });
      return tx.user.update({
        where: { phoneE164 },
        data: { isPhoneVerified: true },
      });
    });

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Account suspended.');
    }

    const accessToken = await this.issueJwt(user.id, user.email, user.role as UserRole, user.tokenVersion);
    return { accessToken, user: { id: user.id, email: user.email, role: user.role, fullName: user.fullName } };
  }

  async requestPasswordReset(identifierRaw: string) {
    const identifier = identifierRaw.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { phoneE164: normalizeNigerianPhoneE164(identifier) }] },
    });
    if (user) {
      await this.issueOtp(user.phoneE164, 'PASSWORD_RESET');
    }
    return { sent: true, expiresInMinutes: 15 };
  }

  async confirmPasswordReset(identifierRaw: string, code: string, newPassword: string) {
    const identifier = identifierRaw.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { phoneE164: normalizeNigerianPhoneE164(identifier) }] },
    });
    if (!user) throw new BadRequestException('Account not found.');

    const otp = await this.prisma.otpVerification.findFirst({
      where: {
        identifier: user.phoneE164,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp || otp.codeHash !== this.hashOtp(code)) {
      throw new BadRequestException('Invalid or expired reset code.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.otpVerification.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
      return tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash: this.hashPassword(newPassword),
          tokenVersion: { increment: 1 },
        },
      });
    });

    await this.redis.setUserTokenVersion(updated.id, updated.tokenVersion);
    return { reset: true };
  }

  private async issueJwt(sub: string, email: string, role: UserRole, tokenVersion: number): Promise<string> {
    return this.jwtService.signAsync({ sub, email, role, tokenVersion });
  }
}
