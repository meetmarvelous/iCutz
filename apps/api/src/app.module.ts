import { Controller, Get, Module, type DynamicModule } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AdminController } from './admin/admin.controller';
import { AnalyticsController } from './analytics/analytics.controller';
import { AnalyticsService } from './analytics/analytics.service';
import { AuthModule } from './auth/auth.module';
import { BarbersController } from './barbers/barbers.controller';
import { BookingsController } from './bookings/bookings.controller';
import { BookingsService } from './bookings/bookings.service';
import { NotificationsService } from './notifications/notifications.service';
import { PaymentGatewayService } from './payments/payment-gateway.service';
import { WebhooksController } from './payments/webhooks.controller';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { StorageService } from './storage/storage.service';
import {
  BOOKING_TIMERS_QUEUE,
  BookingTimersProcessor,
} from './workers/booking-timers.processor';
import { BookingTimersService } from './workers/booking-timers.service';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'icutz-api' };
  }
}

const optionalBullModules: DynamicModule[] =
  process.env.REDIS_URL && !process.env.SKIP_REDIS_CONNECT
    ? [
        BullModule.forRoot({
          connection: { url: process.env.REDIS_URL },
        }),
        BullModule.registerQueue({ name: BOOKING_TIMERS_QUEUE }),
      ]
    : [];

@Module({
  imports: [PrismaModule, RedisModule, AuthModule, ...optionalBullModules],
  controllers: [
    HealthController,
    BookingsController,
    WebhooksController,
    BarbersController,
    AdminController,
    AnalyticsController,
  ],
  providers: [
    BookingsService,
    BookingTimersService,
    ...(optionalBullModules.length > 0 ? [BookingTimersProcessor] : []),
    PaymentGatewayService,
    NotificationsService,
    StorageService,
    AnalyticsService,
  ],
})
export class AppModule {}
