import React, { useMemo, useState } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Clock, Home, KeyRound, MapPin, ShieldAlert, X } from 'lucide-react-native';
import {
  formatNairaFromKobo,
  shouldRevealHomeAddress,
  type BookingRecord,
} from '@icutz/shared';
import {
  AppButton,
  AppHeader,
  BottomSheetModal,
  Chip,
  EmptyState,
  IconButton,
  OtpCodeInput,
  ScreenShell,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { useAppStore } from '@/store/app-store';

const REJECTION_REASONS = [
  'Already booked off-app / schedule conflict',
  'Home service distance too far',
  'Unavailable for this time slot',
  'Emergency / personal day off',
];

export default function BarberStudioScreen() {
  const router = useRouter();
  const {
    session,
    bookings,
    barberIsOnline,
    toggleBarberOnline,
    acceptBooking,
    declineBooking,
    startServiceWithPin,
    completeService,
  } = useAppStore();

  const [rejectTarget, setRejectTarget] = useState<BookingRecord | null>(null);
  const [selectedReason, setSelectedReason] = useState(REJECTION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  const [pinTarget, setPinTarget] = useState<BookingRecord | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const barberBookings = useMemo(
    () => bookings.filter((b) => b.barberId === 'barber-tunde'),
    [bookings],
  );

  const pendingRequests = useMemo(
    () => barberBookings.filter((b) => b.status === 'PENDING_ACCEPTANCE'),
    [barberBookings],
  );

  const activeJobs = useMemo(
    () => barberBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS'),
    [barberBookings],
  );

  const completedCount = useMemo(
    () => 24 + barberBookings.filter((b) => b.status === 'COMPLETED').length,
    [barberBookings],
  );

  const pendingPayoutKobo = useMemo(
    () =>
      1800_000 +
      barberBookings
        .filter((b) => b.status === 'COMPLETED')
        .reduce((sum, b) => sum + b.barberNetKobo, 0),
    [barberBookings],
  );

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const reason = customReason.trim() || selectedReason;
    declineBooking(rejectTarget.id, reason);
    setRejectTarget(null);
    setCustomReason('');
  };

  const handleStartWithPin = () => {
    if (!pinTarget) return;
    setPinError(null);
    try {
      startServiceWithPin(pinTarget.id, enteredPin);
      setPinTarget(null);
      setEnteredPin('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Invalid PIN.');
    }
  };

  const isPendingKyc = session?.role === 'BARBER_PENDING';
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  return (
    <ScreenShell
      header={
        <AppHeader
          title="Barber Studio"
          subtitle="Incoming requests & active jobs"
          rightSlot={
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: barberIsOnline }}
              accessibilityLabel="Toggle availability status"
              onPress={toggleBarberOnline}
              className="flex-row items-center gap-2 rounded-full bg-surface-container border border-outline pl-3 pr-1.5 py-1.5"
            >
              <Text
                className="text-xs text-on-surface"
                style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
              >
                {barberIsOnline ? 'Available' : 'Offline'}
              </Text>
              <View
                className={`w-10 h-6 rounded-full justify-center px-1 ${
                  barberIsOnline ? 'bg-primary items-end' : 'bg-surface-container-high items-start'
                }`}
              >
                <View className="w-4 h-4 rounded-full bg-on-primary" />
              </View>
            </Pressable>
          }
        />
      }
      contentContainerClassName="px-5 pt-4 pb-6 gap-7"
    >
      {isPendingKyc ? (
        <View className="bg-accent-container border border-outline rounded-md p-4 gap-3">
          <View className="flex-row items-center gap-2">
            <ShieldAlert size={18} color="#B45309" />
            <Text className="font-semibold text-sm text-on-accent-container">
              Verification Pending Approval
            </Text>
          </View>
          <Text className="text-xs text-on-accent-container leading-4">
            Your profile is hidden from client search and cannot receive bookings until Admin verifies your government ID.
          </Text>
          <AppButton
            label="View / Update KYC Profile"
            size="sm"
            onPress={() => router.push('/(barber)/kyc')}
          />
        </View>
      ) : null}

      {/* Responsive Metrics: 1+2 hierarchy on mobile (<768px), 3-column on wide screens */}
      {isWide ? (
        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-surface-container border border-outline rounded-md p-3.5 justify-between gap-2">
            <Text className="text-xs text-on-surface-variant">Total Earnings</Text>
            <Text
              className="font-semibold text-base text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              ₦142,500
            </Text>
          </View>
          <View className="flex-1 bg-surface-container border border-outline rounded-md p-3.5 justify-between gap-2">
            <Text className="text-xs text-on-surface-variant">Completed Jobs</Text>
            <Text
              className="font-semibold text-base text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {completedCount}
            </Text>
          </View>
          <View className="flex-1 bg-surface-container border border-outline rounded-md p-3.5 justify-between gap-2">
            <Text className="text-xs text-on-surface-variant">Pending Payouts</Text>
            <Text
              className="font-semibold text-base text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatNairaFromKobo(pendingPayoutKobo)}
            </Text>
          </View>
        </View>
      ) : (
        <View className="gap-2.5">
          <View className="bg-surface-container border border-outline rounded-md p-4 flex-row items-center justify-between gap-3">
            <View className="gap-0.5 min-w-0 flex-1">
              <Text className="text-xs text-on-surface-variant">Total Earnings</Text>
              <Text
                numberOfLines={1}
                className="font-bold text-2xl text-on-surface"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                ₦142,500
              </Text>
            </View>
            <StatusBadge label="Lifetime Net" />
          </View>
          <View className="flex-row gap-2.5">
            <View className="flex-1 min-w-0 bg-surface-container border border-outline rounded-md p-3.5 gap-1">
              <Text numberOfLines={1} className="text-xs text-on-surface-variant">
                Completed Jobs
              </Text>
              <Text
                numberOfLines={1}
                className="font-semibold text-lg text-on-surface"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {completedCount}
              </Text>
            </View>
            <View className="flex-1 min-w-0 bg-surface-container border border-outline rounded-md p-3.5 gap-1">
              <Text numberOfLines={1} className="text-xs text-on-surface-variant">
                Pending Payouts
              </Text>
              <Text
                numberOfLines={1}
                className="font-semibold text-lg text-on-surface"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatNairaFromKobo(pendingPayoutKobo)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Incoming Requests */}
      <View className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-semibold text-lg text-on-surface">Incoming Requests</Text>
          <Text
            className="text-xs text-on-surface-variant"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {pendingRequests.length} active
          </Text>
        </View>

        {pendingRequests.length === 0 ? (
          <EmptyState
            title="No pending requests"
            description="New client bookings awaiting your 30-minute SLA confirmation will appear here."
          />
        ) : (
          <View className="gap-3">
            {pendingRequests.map((req) => {
              const showExactAddress = shouldRevealHomeAddress(req.status);
              return (
                <View
                  key={req.id}
                  className="bg-surface-container border border-outline rounded-md p-4 gap-4"
                >
                  <View className="flex-row items-center justify-between">
                    <StatusBadge
                      label="24m left to respond"
                      tone="accent"
                      leftIcon={<Clock size={13} color="#B45309" />}
                    />
                    <Text className="font-medium text-xs text-on-surface-variant">30-min SLA</Text>
                  </View>

                  <View className="flex-row items-baseline justify-between gap-3">
                    <View className="flex-1 gap-1">
                      <Text className="font-semibold text-lg text-on-surface">
                        {req.services.map((s) => s.name).join(' + ')}
                      </Text>
                      <View className="flex-row items-center gap-1.5">
                        <Calendar size={14} color="#6B7280" />
                        <Text className="text-sm text-on-surface-variant">Today, 4:30 PM</Text>
                      </View>
                    </View>
                    <View className="items-end gap-0.5">
                      <Text
                        className="font-semibold text-xl text-on-surface"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {formatNairaFromKobo(req.barberNetKobo)}
                      </Text>
                      <Text className="text-xs text-on-surface-variant">Net earnings</Text>
                    </View>
                  </View>

                  {/* Neighbourhood Badge — exact address masked before CONFIRMED */}
                  <View className="pt-3 border-t border-outline gap-1.5">
                    <StatusBadge
                      label={`${req.deliveryMode === 'HOME' ? 'Home Service' : 'Salon'} · ${req.neighbourhood}`}
                      leftIcon={<Home size={13} color="#B45309" />}
                    />
                    <Text className="text-xs text-on-surface-variant">
                      {showExactAddress
                        ? req.homeStreetAddress
                        : 'Exact home address stays hidden until accepted'}
                    </Text>
                  </View>

                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <AppButton
                        label="Reject"
                        variant="secondary"
                        size="sm"
                        disabled={isPendingKyc}
                        onPress={() => setRejectTarget(req)}
                      />
                    </View>
                    <View className="flex-1">
                      <AppButton
                        label="Accept"
                        size="sm"
                        disabled={isPendingKyc}
                        onPress={() => acceptBooking(req.id)}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Active Confirmed & In-Progress Jobs (Exact Address + 4-Digit Check-in PIN Entry) */}
      <View className="gap-3">
        <Text className="font-semibold text-lg text-on-surface">Active & Confirmed Jobs</Text>
        {activeJobs.length === 0 ? (
          <EmptyState
            title="No active jobs yet"
            description="Accepted requests appear here with the client's full address and check-in PIN prompt."
          />
        ) : (
          <View className="gap-3">
            {activeJobs.map((job) => (
              <View
                key={job.id}
                className="bg-surface-container border border-outline rounded-md p-4 gap-3"
              >
                <View className="flex-row items-center justify-between">
                  <StatusBadge
                    label={job.status === 'IN_PROGRESS' ? 'In Progress' : 'Confirmed'}
                    tone={job.status === 'IN_PROGRESS' ? 'accent' : 'success'}
                  />
                  <Text
                    className="font-semibold text-sm text-on-surface"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {formatNairaFromKobo(job.barberNetKobo)} net
                  </Text>
                </View>

                <View className="gap-1">
                  <Text className="font-semibold text-base text-on-surface">
                    {job.clientName} · {job.services.map((s) => s.name).join(' + ')}
                  </Text>
                  <View className="flex-row items-start gap-1.5">
                    <MapPin size={14} color="#B45309" />
                    <Text className="text-xs text-on-surface-variant flex-1">
                      {job.deliveryMode === 'HOME'
                        ? `${job.homeStreetAddress} (${job.homeLandmark ?? ''})`
                        : job.salonAddress ?? job.neighbourhood}
                    </Text>
                  </View>
                </View>

                {job.status === 'CONFIRMED' ? (
                  <AppButton
                    label="Start Service (Enter Check-in PIN)"
                    leftIcon={<KeyRound size={15} color="#FFFFFF" />}
                    onPress={() => {
                      setPinTarget(job);
                      setEnteredPin('');
                      setPinError(null);
                    }}
                  />
                ) : (
                  <AppButton
                    label="Complete Service"
                    onPress={() => completeService(job.id)}
                  />
                )}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Rejection Reason Modal */}
      <BottomSheetModal
        visible={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reason for Rejection"
      >
        <View className="flex-row flex-wrap gap-2">
          {REJECTION_REASONS.map((reason) => (
            <Chip
              key={reason}
              label={reason}
              selected={selectedReason === reason}
              onPress={() => setSelectedReason(reason)}
            />
          ))}
        </View>
        <TextField
          label="Optional note"
          value={customReason}
          onChangeText={setCustomReason}
          placeholder="Add another reason if needed..."
        />
        <AppButton
          label="Confirm Reject & Auto-Refund Client"
          variant="danger"
          onPress={handleConfirmReject}
        />
      </BottomSheetModal>

      {/* 4-Digit Client Check-in PIN Modal */}
      <Modal
        visible={Boolean(pinTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setPinTarget(null)}
      >
        <View className="flex-1 justify-center px-5 bg-black/45">
          <View className="bg-surface-container border border-outline rounded-md p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-base text-on-surface">Enter Client Check-in PIN</Text>
              <IconButton accessibilityLabel="Close" onPress={() => setPinTarget(null)}>
                <X size={18} color="#111111" />
              </IconButton>
            </View>
            <Text className="text-xs text-on-surface-variant">
              Ask {pinTarget?.clientName} for their 4-digit check-in PIN to start the appointment.
              {pinTarget?.checkInPin ? ` (Demo PIN: ${pinTarget.checkInPin})` : ''}
            </Text>
            <OtpCodeInput
              length={4}
              value={enteredPin}
              onChange={(v) => {
                setEnteredPin(v);
                if (pinError) setPinError(null);
              }}
              autoFocus
              error={pinError ?? undefined}
            />
            <AppButton
              label="Verify PIN & Start Service"
              disabled={enteredPin.length !== 4}
              onPress={handleStartWithPin}
            />
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
