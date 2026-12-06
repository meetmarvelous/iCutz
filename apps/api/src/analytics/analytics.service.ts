import { Injectable } from '@nestjs/common';
import type { AnalyticsEventName } from '@icutz/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async logEvent(input: {
    eventName: AnalyticsEventName;
    userId?: string;
    bookingId?: string;
    city?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    if (!process.env.DATABASE_URL || process.env.SKIP_DB_CONNECT) return;
    await this.prisma.analyticsEvent.create({
      data: {
        eventName: input.eventName,
        userId: input.userId,
        bookingId: input.bookingId,
        city: input.city,
        metadata: (input.metadata ?? {}) as object,
      },
    });
  }
}
