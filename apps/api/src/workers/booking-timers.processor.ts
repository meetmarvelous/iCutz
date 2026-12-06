import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { BookingTimersService } from './booking-timers.service';

export const BOOKING_TIMERS_QUEUE = 'booking-timers';

@Processor(BOOKING_TIMERS_QUEUE)
export class BookingTimersProcessor extends WorkerHost {
  constructor(private readonly timers: BookingTimersService) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    switch (job.name) {
      case 'reconcile-pending-payments':
        return this.timers.reconcilePendingPayments();
      case 'expire-timed-out-slas':
        return this.timers.expireTimedOutBarberSlas();
      case 'clear-completed-payouts':
        return this.timers.clearCompletedPayouts();
      default:
        return null;
    }
  }
}
