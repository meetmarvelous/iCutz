import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { Calendar, CheckCircle2, Clock, MapPin, MoreHorizontal, Star, X } from 'lucide-react-native';
import {
  calculateCancellationSettlement,
  formatNairaFromKobo,
  formatSpacedPin,
  submitReviewSchema,
  type BookingRecord,
} from '@icutz/shared';
import {
  AppButton,
  AppHeader,
  BottomSheetModal,
  EmptyState,
  FilterBar,
  IconButton,
  ScreenShell,
  SegmentedTabs,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { getBarberAvatarSource } from '@/lib/avatars';
import { useAppStore } from '@/store/app-store';

export default function ClientBookingsScreen() {
  const { bookings, cancelClientBooking, flagDispute, submitBookingReview } = useAppStore();
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming');

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<BookingRecord | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Dispute modal state
  const [disputeTarget, setDisputeTarget] = useState<BookingRecord | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [menuBooking, setMenuBooking] = useState<BookingRecord | null>(null);

  const upcomingBookings = useMemo(
    () =>
      bookings.filter((b) =>
        ['PAYMENT_PENDING', 'PENDING_ACCEPTANCE', 'CONFIRMED', 'IN_PROGRESS', 'DISPUTED'].includes(
          b.status,
        ),
      ),
    [bookings],
  );

  const historyBookings = useMemo(
    () =>
      bookings.filter((b) =>
        [
          'COMPLETED',
          'DECLINED',
          'AUTO_EXPIRED',
          'CANCELLED_BY_CLIENT',
          'CANCELLED_BY_BARBER',
          'NO_SHOW',
          'RESOLVED_REFUND',
          'RESOLVED_PAYOUT',
        ].includes(b.status),
      ),
    [bookings],
  );

  const getBadgeTone = (status: BookingRecord['status']) => {
    if (status === 'CONFIRMED' || status === 'COMPLETED') return 'success' as const;
    if (status === 'PENDING_ACCEPTANCE' || status === 'IN_PROGRESS') return 'accent' as const;
    if (status === 'DISPUTED' || status === 'DECLINED' || status === 'CANCELLED_BY_BARBER') {
      return 'error' as const;
    }
    return 'neutral' as const;
  };

  const handleConfirmCancel = (hoursBeforeSlot: number) => {
    if (!cancelTarget) return;
    const summary = cancelClientBooking(cancelTarget.id, hoursBeforeSlot);
    setCancelTarget(null);
    setCancelNotice(summary);
  };

  const handleSubmitReview = () => {
    if (!reviewTarget) return;
    setReviewError(null);
    const parsed = submitReviewSchema.safeParse({
      bookingId: reviewTarget.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? 'Add a rating and comment.');
      return;
    }
    submitBookingReview(reviewTarget.id, reviewRating, reviewComment);
    setReviewTarget(null);
    setReviewComment('');
    setReviewRating(5);
  };

  const handleSubmitDispute = () => {
    if (!disputeTarget || disputeReason.trim().length < 5) return;
    flagDispute(disputeTarget.id, disputeReason.trim());
    setDisputeTarget(null);
    setDisputeReason('');
  };

  return (
    <ScreenShell
      header={
        <AppHeader
          title="My Bookings"
          subtitle="Upcoming sessions and history"
          bottomSlot={
            <FilterBar variant="padded">
              <SegmentedTabs
                accessibilityLabel="Booking filter"
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'upcoming', label: 'Upcoming' },
                  { value: 'history', label: 'History' },
                ]}
              />
            </FilterBar>
          }
        />
      }
      contentContainerClassName="px-5 pt-4 pb-6 gap-5"
    >
      {cancelNotice ? (
        <View className="bg-surface-container border border-outline rounded-md p-3.5 flex-row items-center justify-between gap-2">
          <Text className="text-xs text-on-surface flex-1">{cancelNotice}</Text>
          <Pressable hitSlop={8} onPress={() => setCancelNotice(null)}>
            <X size={16} color="#6B7280" />
          </Pressable>
        </View>
      ) : null}

      {tab === 'upcoming' ? (
        upcomingBookings.length === 0 ? (
          <EmptyState
            title="No upcoming bookings"
            description="Book a verified barber from the Explore tab to see your confirmed appointments and check-in PIN here."
          />
        ) : (
          <View className="gap-4">
            {upcomingBookings.map((booking) => (
              <View
                key={booking.id}
                className="bg-surface-container border border-outline rounded-md p-4 gap-4"
              >
                <View className="flex-row items-center justify-between">
                  <StatusBadge
                    label={booking.status === 'CONFIRMED' ? 'Confirmed' : booking.status.replace(/_/g, ' ')}
                    tone={getBadgeTone(booking.status)}
                    leftIcon={
                      booking.status === 'CONFIRMED' ? (
                        <CheckCircle2 size={13} color="#15803D" />
                      ) : (
                        <Clock size={13} color="#B45309" />
                      )
                    }
                  />
                  <Text
                    className="font-medium text-sm text-on-surface"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatNairaFromKobo(booking.totalPaidKobo)}
                  </Text>
                </View>

                <View className="flex-row items-center gap-3">
                  <Image
                    source={getBarberAvatarSource(booking.barberAvatarKey)}
                    className="w-12 h-12 rounded-full border border-outline"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text className="font-semibold text-base text-on-surface">
                      {booking.barberName}
                    </Text>
                    <Text className="text-sm text-on-surface-variant">
                      {booking.services.map((s) => s.name).join(' + ')}
                    </Text>
                  </View>
                </View>

                <View className="pt-3 border-t border-outline gap-2">
                  <View className="flex-row items-center gap-2">
                    <Calendar size={14} color="#6B7280" />
                    <Text className="text-xs font-medium text-on-surface">
                      {new Date(booking.slotStartIso).toLocaleString('en-NG', {
                        weekday: 'short',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <MapPin size={14} color="#6B7280" />
                    <Text className="text-xs text-on-surface-variant flex-1">
                      {booking.deliveryMode === 'HOME'
                        ? `Home Service · ${booking.homeStreetAddress}`
                        : `Salon Visit · ${booking.salonAddress ?? booking.neighbourhood}`}
                    </Text>
                  </View>
                </View>

                {booking.status === 'CONFIRMED' && booking.checkInPin ? (
                  <View className="rounded-md bg-surface border border-outline p-3.5 items-center gap-1">
                    <Text
                      className="font-semibold text-base text-on-surface tracking-widest"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      Check-in PIN: {formatSpacedPin(booking.checkInPin)}
                    </Text>
                    <Text className="text-xs text-on-surface-variant text-center">
                      Share this PIN with your barber when service starts.
                    </Text>
                  </View>
                ) : null}

                {booking.status === 'CONFIRMED' || booking.status === 'PENDING_ACCEPTANCE' ? (
                  <View className="flex-row items-center gap-2">
                    <View className="flex-1">
                      <AppButton
                        label="Cancel Booking"
                        variant="secondary"
                        size="sm"
                        onPress={() => setCancelTarget(booking)}
                      />
                    </View>
                    {booking.status === 'CONFIRMED' ? (
                      <IconButton
                        accessibilityLabel="More booking options"
                        onPress={() => setMenuBooking(booking)}
                      >
                        <MoreHorizontal size={18} color="#111111" />
                      </IconButton>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )
      ) : null}

      {/* Past Booking Section (shown in Upcoming preview if unreviewed + History tab) */}
      {(tab === 'history' || historyBookings.some((b) => b.status === 'COMPLETED' && !b.hasReview)) && (
        <View className="gap-3 pt-1">
          <Text className="font-semibold text-lg text-on-surface">
            {tab === 'upcoming' ? 'Past Booking' : 'Booking History'}
          </Text>
          {historyBookings.map((past) => (
            <View
              key={past.id}
              className="bg-surface-container border border-outline rounded-md p-4 gap-3"
            >
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-3 flex-1">
                  <Image
                    source={getBarberAvatarSource(past.barberAvatarKey)}
                    className="w-11 h-11 rounded-full border border-outline"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text className="font-semibold text-sm text-on-surface">
                      {past.barberName}
                    </Text>
                    <Text className="text-xs text-on-surface-variant">
                      {past.services.map((s) => s.name).join(' + ')} ·{' '}
                      {formatNairaFromKobo(past.totalPaidKobo)}
                    </Text>
                  </View>
                </View>

                {past.status === 'COMPLETED' && !past.hasReview ? (
                  <Pressable hitSlop={8} onPress={() => setReviewTarget(past)}>
                    <Text className="font-medium text-xs text-accent">Leave Review</Text>
                  </Pressable>
                ) : (
                  <StatusBadge label={past.hasReview ? 'Reviewed' : past.status.replace(/_/g, ' ')} />
                )}
              </View>

              {past.status === 'COMPLETED' && tab === 'history' ? (
                <View className="pt-2 border-t border-outline flex-row justify-end">
                  <Pressable hitSlop={8} onPress={() => setDisputeTarget(past)}>
                    <Text className="text-xs text-on-surface-variant underline">
                      Report issue (within 24h)
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}

      {/* Cancel Policy Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <View className="flex-1 justify-center px-5 bg-black/45">
          <View className="bg-surface-container border border-outline rounded-md p-5 gap-4">
            <Text className="font-semibold text-base text-on-surface">Cancel Booking?</Text>
            {cancelTarget ? (
              <View className="gap-2">
                <Text className="text-xs text-on-surface-variant">
                  • &gt;4 hours before slot: 100% refund (
                  {formatNairaFromKobo(
                    calculateCancellationSettlement({
                      scenario: 'CLIENT_CANCEL',
                      totalPaidKobo: cancelTarget.totalPaidKobo,
                      commissionBps: cancelTarget.commissionBps,
                      hoursBeforeSlot: 6,
                    }).clientRefundKobo,
                  )}
                  )
                </Text>
                <Text className="text-xs text-on-surface-variant">
                  • &lt;4 hours before slot: 80% refund (
                  {formatNairaFromKobo(
                    calculateCancellationSettlement({
                      scenario: 'CLIENT_CANCEL',
                      totalPaidKobo: cancelTarget.totalPaidKobo,
                      commissionBps: cancelTarget.commissionBps,
                      hoursBeforeSlot: 2,
                    }).clientRefundKobo,
                  )}
                  ), 20% fee retained.
                </Text>
              </View>
            ) : null}
            <View className="gap-2">
              <AppButton
                label="Confirm Cancel (>4h Refund 100%)"
                onPress={() => handleConfirmCancel(6)}
              />
              <AppButton
                label="Simulate Late Cancel (<4h Refund 80%)"
                variant="secondary"
                size="sm"
                onPress={() => handleConfirmCancel(2)}
              />
              <AppButton
                label="Keep Booking"
                variant="ghost"
                size="sm"
                onPress={() => setCancelTarget(null)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Review Modal */}
      <BottomSheetModal
        visible={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Rate ${reviewTarget?.barberName ?? 'Barber'}`}
      >
        <View className="flex-row items-center justify-center gap-3 py-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable
              key={star}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${star} stars`}
              onPress={() => setReviewRating(star)}
            >
              <Star
                size={28}
                color="#B45309"
                fill={star <= reviewRating ? '#B45309' : 'transparent'}
              />
            </Pressable>
          ))}
        </View>

        <TextField
          label="Your feedback"
          value={reviewComment}
          onChangeText={setReviewComment}
          placeholder="How was the haircut, punctuality, and professionalism?"
          multiline
        />
        {reviewError ? <Text className="text-xs text-error">{reviewError}</Text> : null}

        <AppButton label="Submit Review" onPress={handleSubmitReview} />
      </BottomSheetModal>

      {/* Booking Secondary Actions Sheet */}
      <BottomSheetModal
        visible={Boolean(menuBooking)}
        onClose={() => setMenuBooking(null)}
        title={`Booking ${menuBooking?.referenceCode ?? ''}`}
      >
        <Text className="text-xs text-on-surface-variant">
          Need help with this appointment? Flagging an issue freezes barber payout for Admin review.
        </Text>
        <AppButton
          label="Flag Dispute / Report Issue"
          variant="danger"
          onPress={() => {
            const target = menuBooking;
            setMenuBooking(null);
            if (target) setDisputeTarget(target);
          }}
        />
        <AppButton label="Close" variant="secondary" onPress={() => setMenuBooking(null)} />
      </BottomSheetModal>

      {/* Dispute Modal */}
      <BottomSheetModal
        visible={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Flag Booking Issue"
      >
        <Text className="text-xs text-on-surface-variant">
          Raising a dispute freezes barber payout and escalates to Admin Operations for review.
        </Text>
        <TextField
          label="Describe the issue"
          value={disputeReason}
          onChangeText={setDisputeReason}
          placeholder="e.g., Barber did not arrive or service incomplete..."
          multiline
        />
        <AppButton label="Submit Dispute" variant="danger" onPress={handleSubmitDispute} />
      </BottomSheetModal>
    </ScreenShell>
  );
}
