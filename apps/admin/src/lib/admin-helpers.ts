import { formatNairaFromKobo, type PayoutLedgerEntry } from '@icutz/shared';

export function buildPayoutBatchCsv(entries: PayoutLedgerEntry[]): string {
  const header = [
    'Barber ID',
    'Barber Name',
    'Bank Name',
    'Account Number',
    'Cleared Jobs',
    'Cleared Net (NGN)',
    'Status',
  ].join(',');

  const rows = entries.map((entry) =>
    [
      entry.barberId,
      `"${entry.barberName.replace(/"/g, '""')}"`,
      `"${entry.bankName.replace(/"/g, '""')}"`,
      `"\t${entry.accountNumber}"`,
      String(entry.clearedJobsCount),
      `"${formatNairaFromKobo(entry.clearedNetKobo)}"`,
      entry.status,
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function getBookingStatusBadgeClass(status: string): string {
  if (status === 'CONFIRMED' || status === 'IN_PROGRESS') {
    return 'bg-primary text-on-primary';
  }
  if (status === 'PENDING_ACCEPTANCE' || status === 'PAYMENT_PENDING') {
    return 'bg-accent-container text-on-accent-container';
  }
  if (status === 'DISPUTED' || status === 'DECLINED' || status === 'CANCELLED_BY_BARBER') {
    return 'bg-error text-on-error';
  }
  if (status === 'COMPLETED' || status === 'RESOLVED_PAYOUT' || status === 'RESOLVED_REFUND') {
    return 'bg-surface-container border border-outline text-success';
  }
  return 'bg-surface-container-low text-on-surface-variant';
}
