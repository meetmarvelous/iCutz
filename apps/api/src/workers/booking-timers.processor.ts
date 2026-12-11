import { OnModuleInit } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';
import { BookingTimersService } from './booking-timers.service';

export const BOOKING_TIMERS_QUEUE = 'booking-timers';

@Processor(BOOKING_TIMERS_QUEUE)
export class BookingTimersProcessor extends WorkerHost implements OnModuleInit {
  constructor(
    private readonly timers: BookingTimersService,
    @InjectQueue(BOOKING_TIMERS_QUEUE) private readonly queue: Queue,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    if (process.env.SKIP_REDIS_CONNECT) return;
    await this.queue.upsertJobScheduler(
      'reconcile-pending-payments-15m',
      { every: 15 * 60_000 },
      { name: 'reconcile-pending-payments', data: {} },
    );
    await this.queue.upsertJobScheduler(
      'expire-timed-out-slas-1m',
      { every: 60_000 },
      { name: 'expire-timed-out-slas', data: {} },
    );
    await this.queue.upsertJobScheduler(
      'clear-completed-payouts-15m',
      { every: 15 * 60_000 },
      { name: 'clear-completed-payouts', data: {} },
    );
    await this.queue.upsertJobScheduler(
      'send-upcoming-reminders-15m',
      { every: 15 * 60_000 },
      { name: 'send-upcoming-reminders', data: {} },
    );
  }

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case 'reconcile-pending-payments':
        return this.timers.reconcilePendingPayments();
      case 'expire-timed-out-slas':
        return this.timers.expireTimedOutBarberSlas();
      case 'clear-completed-payouts':
        return this.timers.clearCompletedPayouts();
      case 'send-upcoming-reminders':
        return this.timers.sendUpcomingReminders();
      default:
        return null;
    }
  }
}
