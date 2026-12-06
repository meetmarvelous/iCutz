import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { CheckCircle2, Lock, Star } from 'lucide-react-native';
import { formatNairaFromKobo } from '@icutz/shared';
import { ScreenShell, StatusBadge } from '@/components/ui';
import { useAppStore } from '@/store/app-store';

export default function BarberEarningsScreen() {
  const { barbers, bookings, kycApplication } = useAppStore();
  const me = barbers[0];

  const completedJobs = useMemo(
    () => bookings.filter((b) => b.barberId === 'barber-tunde' && b.status === 'COMPLETED'),
    [bookings],
  );

  const pendingClearanceKobo = useMemo(
    () => 1800_000 + completedJobs.reduce((sum, b) => sum + b.barberNetKobo, 0),
    [completedJobs],
  );

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-3">
          <Text className="font-bold text-2xl text-on-surface">Earnings & Reviews</Text>
        </View>
      }
      contentContainerClassName="px-5 pt-2 pb-8 gap-6"
    >
      {/* Earnings Summary */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View className="gap-0.5">
            <Text className="text-xs text-on-surface-variant">Total Earnings (Lifetime Net)</Text>
            <Text
              className="font-bold text-2xl text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              ₦142,500
            </Text>
          </View>
          <StatusBadge label="T+1 / Weekly Batch" />
        </View>

        <View className="pt-3 border-t border-outline flex-row gap-4">
          <View className="flex-1 gap-0.5">
            <Text className="text-xs text-on-surface-variant">Completed Jobs</Text>
            <Text
              className="font-semibold text-base text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {24 + completedJobs.length}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-xs text-on-surface-variant">Pending Payouts</Text>
            <Text
              className="font-semibold text-base text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatNairaFromKobo(pendingClearanceKobo)}
            </Text>
          </View>
        </View>
      </View>

      {/* Verified Payout Bank Account */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="font-semibold text-sm text-on-surface">Payout Bank Account</Text>
          <StatusBadge
            label="Verified"
            tone="success"
            leftIcon={<CheckCircle2 size={12} color="#15803D" />}
          />
        </View>
        <Text className="text-sm text-on-surface">{kycApplication.bankName}</Text>
        <Text
          className="text-xs text-on-surface-variant"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {kycApplication.accountNumber} · {kycApplication.accountNameVerified}
        </Text>
        <Text className="text-xs text-on-surface-variant pt-1">
          Undisputed completed bookings clear 24 hours after completion for Admin batch settlement.
        </Text>
      </View>

      {/* Read-Only Client Reviews (PRD 4.3D: strict read-only access) */}
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="font-semibold text-lg text-on-surface">Client Reviews</Text>
          <View className="flex-row items-center gap-1">
            <Lock size={12} color="#6B7280" />
            <Text className="text-xs text-on-surface-variant">Read-only</Text>
          </View>
        </View>

        <View className="gap-3">
          {me.reviews.map((rev) => (
            <View
              key={rev.id}
              className="bg-surface-container border border-outline rounded-md p-4 gap-2"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Text className="font-semibold text-sm text-on-surface">
                    {rev.reviewerFirstName}
                  </Text>
                  <View className="flex-row items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={12} color="#B45309" fill="#B45309" />
                    ))}
                  </View>
                </View>
                <Text className="text-xs text-on-surface-variant">{rev.createdAt}</Text>
              </View>
              <Text className="text-sm text-on-surface-variant leading-5">{rev.comment}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScreenShell>
  );
}
