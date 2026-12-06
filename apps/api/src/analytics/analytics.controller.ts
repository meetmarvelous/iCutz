import { Body, Controller, Post } from '@nestjs/common';
import type { AnalyticsEventName } from '@icutz/shared';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Post('events')
  async track(
    @Body()
    body: {
      eventName: AnalyticsEventName;
      userId?: string;
      bookingId?: string;
      city?: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    await this.analytics.logEvent(body);
    return { logged: true };
  }
}
