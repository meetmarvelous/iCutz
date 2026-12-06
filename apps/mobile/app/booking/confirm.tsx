import React, { useMemo, useRef, useState } from 'react';
import { Image, Modal, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BadgeCheck, Calendar, CheckCircle2, Lock, MapPin, ShieldCheck, X } from 'lucide-react-native';
import {
  calculateBookingPricing,
  createBookingSchema,
  formatDurationMinutes,
  formatNairaFromKobo,
  sumServiceDurationsMinutes,
  type PaymentChannel,
  type PaymentGateway,
  type ServiceDeliveryMode,
} from '@icutz/shared';
import {
  AppButton,
  IconButton,
  ScreenShell,
  SegmentedTabs,
  TextField,
  type TextFieldHandle,
} from '@/components/ui';
import { getBarberAvatarSource } from '@/lib/avatars';
import { useAppStore } from '@/store/app-store';

export default function ConfirmBookingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    barberId?: string;
    serviceIds?: string;
    slotStartIso?: string;
    slotLabel?: string;
  }>();

  const { barbers, services, createBooking } = useAppStore();

  const barber = useMemo(
    () => barbers.find((b) => b.id === params.barberId) ?? barbers[0],
    [barbers, params.barberId],
  );

  const selectedServiceIds = useMemo(
    () => (params.serviceIds ? params.serviceIds.split(',').filter(Boolean) : [services[0].id]),
    [params.serviceIds, services],
  );

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );

  const totalMinutes = useMemo(
    () => sumServiceDurationsMinutes(selectedServices.map((s) => s.durationMinutes)),
    [selectedServices],
  );

  const [deliveryMode, setDeliveryMode] = useState<ServiceDeliveryMode>('HOME');
  const [streetAddress, setStreetAddress] = useState('14 Admiralty Way, Lekki Phase 1');
  const [landmark, setLandmark] = useState('Opposite Mega Chicken');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Step 6 Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [gateway, setGateway] = useState<PaymentGateway>('PAYSTACK');
  const [channel, setChannel] = useState<PaymentChannel>('CARD');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [receiptRef, setReceiptRef] = useState<string | null>(null);

  const landmarkRef = useRef<TextFieldHandle>(null);

  const pricing = useMemo(
    () =>
      calculateBookingPricing({
        servicePricesKobo: selectedServices.map((s) => s.basePriceKobo),
        deliveryMode,
        homeServiceSurchargeKobo: barber.homeServiceSurchargeKobo,
        commissionBps: 1500,
      }),
    [selectedServices, deliveryMode, barber.homeServiceSurchargeKobo],
  );

  const slotStartIso = params.slotStartIso ?? '2026-12-07T14:30:00.000Z';
  const slotLabel = params.slotLabel ?? 'Today, 2:30 PM';

  const handleOpenCheckout = () => {
    setValidationError(null);
    const parsed = createBookingSchema.safeParse({
      barberId: barber.id,
      serviceIds: selectedServices.map((s) => s.id),
      slotStartIso,
      deliveryMode,
      homeStreetAddress: deliveryMode === 'HOME' ? streetAddress : undefined,
      homeLandmark: deliveryMode === 'HOME' ? landmark : undefined,
      paymentGateway: gateway,
      paymentChannel: channel,
      idempotencyKey: `idem-preview-${Date.now()}`,
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Please complete all required fields.');
      return;
    }

    setPaymentError(null);
    setPaymentModalOpen(true);
  };

  const handleCompletePayment = (simulateFailure: boolean) => {
    if (isPaying) return;
    setIsPaying(true);
    setPaymentError(null);

    if (simulateFailure) {
      setIsPaying(false);
      setPaymentError(
        `${gateway === 'PAYSTACK' ? 'Paystack' : 'Flutterwave'} could not authorize this payment. Your slot lock has been released—retry or switch gateway.`,
      );
      return;
    }

    const created = createBooking({
      barberId: barber.id,
      serviceIds: selectedServices.map((s) => s.id),
      slotStartIso,
      deliveryMode,
      homeStreetAddress: deliveryMode === 'HOME' ? streetAddress : undefined,
      homeLandmark: deliveryMode === 'HOME' ? landmark : undefined,
      paymentGateway: gateway,
    });

    setIsPaying(false);
    setPaymentModalOpen(false);
    setReceiptRef(created.referenceCode);
  };

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-3 flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-3">
            <IconButton accessibilityLabel="Go back" onPress={() => router.back()}>
              <ArrowLeft size={20} color="#111111" />
            </IconButton>
            <Text className="font-semibold text-lg text-on-surface">Confirm Booking</Text>
          </View>
          <Text
            className="font-medium text-xs text-on-surface-variant"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            Step 5 of 6
          </Text>
        </View>
      }
      footer={
        receiptRef ? null : (
          <View className="px-5 pt-3 pb-4 gap-2 items-center">
            <AppButton
              label={`Pay ${formatNairaFromKobo(pricing.totalPaidKobo)}`}
              onPress={handleOpenCheckout}
            />
            <View className="flex-row items-center gap-1.5">
              <Lock size={12} color="#6B7280" />
              <Text className="text-xs text-on-surface-variant">
                Secured by Paystack & Flutterwave
              </Text>
            </View>
          </View>
        )
      }
      contentContainerClassName="px-5 pt-2 pb-6 gap-6"
    >
      {/* Selected Barber & Service Summary Card */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <View className="flex-row items-center gap-3">
          <Image
            source={getBarberAvatarSource(barber.avatarKey)}
            className="w-12 h-12 rounded-full border border-outline"
          />
          <View className="flex-1 gap-0.5">
            <View className="flex-row items-center gap-1.5">
              <Text className="font-semibold text-base text-on-surface">{barber.fullName}</Text>
              <BadgeCheck size={15} color="#B45309" />
            </View>
            <Text className="text-sm text-on-surface-variant">
              {selectedServices.map((s) => s.name).join(' + ')}
            </Text>
          </View>
        </View>

        <View className="pt-3 border-t border-outline flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={14} color="#6B7280" />
            <Text
              className="font-medium text-xs text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {slotLabel}
            </Text>
          </View>
          <Text
            className="text-xs text-on-surface-variant"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {formatDurationMinutes(totalMinutes)}
          </Text>
        </View>
      </View>

      {/* Salon vs Home Service Segmented Toggle */}
      <View className="gap-3">
        <SegmentedTabs
          accessibilityLabel="Service delivery mode"
          value={deliveryMode}
          onChange={(mode) => {
            setDeliveryMode(mode);
            setValidationError(null);
          }}
          options={[
            { value: 'SALON', label: 'Salon Visit' },
            { value: 'HOME', label: 'Home Service' },
          ]}
        />

        {deliveryMode === 'HOME' ? (
          <View className="bg-surface-container border border-outline rounded-md p-4 gap-4">
            <TextField
              label="Street address"
              value={streetAddress}
              onChangeText={setStreetAddress}
              placeholder="Enter street address"
              returnKeyType="next"
              onSubmitEditing={() => landmarkRef.current?.focus()}
            />
            <TextField
              ref={landmarkRef}
              label="Nearest landmark"
              value={landmark}
              onChangeText={setLandmark}
              placeholder="e.g. Gate color, estate name"
              returnKeyType="done"
            />
          </View>
        ) : (
          <View className="bg-surface-container border border-outline rounded-md p-4 flex-row items-start gap-3">
            <MapPin size={18} color="#B45309" />
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-xs text-on-surface">Barber Salon Address</Text>
              <Text className="text-sm text-on-surface-variant">{barber.salonAddress}</Text>
            </View>
          </View>
        )}

        {validationError ? <Text className="text-xs text-error">{validationError}</Text> : null}
      </View>

      {/* Itemized Price Breakdown */}
      <View className="gap-2">
        <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
          <Text className="font-semibold text-sm text-on-surface">Price Breakdown</Text>
          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-on-surface-variant">Service Base Price</Text>
              <Text
                className="text-sm text-on-surface"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatNairaFromKobo(pricing.serviceBaseTotalKobo)}
              </Text>
            </View>
            {deliveryMode === 'HOME' ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-on-surface-variant">Home Service Fee</Text>
                <Text
                  className="text-sm text-on-surface"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatNairaFromKobo(pricing.homeServiceFeeKobo)}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="pt-3 border-t border-outline flex-row items-center justify-between">
            <Text className="font-semibold text-base text-on-surface">Total</Text>
            <Text
              className="font-bold text-lg text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatNairaFromKobo(pricing.totalPaidKobo)}
            </Text>
          </View>
        </View>

        <Text className="text-xs text-on-surface-variant text-center pt-1">
          Free cancellation &gt;4h before slot. &lt;4h retains 20% fee.
        </Text>
      </View>

      {/* Step 6: Paystack / Flutterwave Checkout Modal */}
      <Modal
        visible={paymentModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPaymentModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/45">
          <View className="bg-surface-container rounded-t-2xl p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <ShieldCheck size={18} color="#15803D" />
                <Text className="font-semibold text-base text-on-surface">Step 6 of 6 · Escrow Payment</Text>
              </View>
              <IconButton accessibilityLabel="Close payment modal" onPress={() => setPaymentModalOpen(false)}>
                <X size={18} color="#111111" />
              </IconButton>
            </View>

            <View className="gap-2">
              <Text className="text-xs font-medium text-on-surface-variant">Gateway</Text>
              <SegmentedTabs
                value={gateway}
                onChange={setGateway}
                options={[
                  { value: 'PAYSTACK', label: 'Paystack (Primary)' },
                  { value: 'FLUTTERWAVE', label: 'Flutterwave (Failover)' },
                ]}
              />
            </View>

            <View className="gap-2">
              <Text className="text-xs font-medium text-on-surface-variant">Payment Channel</Text>
              <SegmentedTabs
                value={channel}
                onChange={setChannel}
                options={[
                  { value: 'CARD', label: 'Card' },
                  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                ]}
              />
            </View>

            {paymentError ? (
              <View className="bg-surface border border-error rounded-md p-3">
                <Text className="text-xs text-error">{paymentError}</Text>
              </View>
            ) : null}

            <View className="gap-2 pt-1">
              <AppButton
                label={
                  paymentError
                    ? `Retry Payment (${formatNairaFromKobo(pricing.totalPaidKobo)})`
                    : `Complete Payment (${formatNairaFromKobo(pricing.totalPaidKobo)})`
                }
                loading={isPaying}
                onPress={() => handleCompletePayment(false)}
              />
              <AppButton
                label="Simulate Payment Failure / Timeout"
                variant="secondary"
                size="sm"
                onPress={() => handleCompletePayment(true)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Payment Confirmation Receipt Modal */}
      <Modal
        visible={Boolean(receiptRef)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setReceiptRef(null);
          router.replace('/(client)/bookings');
        }}
      >
        <View className="flex-1 justify-center px-5 bg-black/45">
          <View className="bg-surface-container border border-outline rounded-md p-6 items-center gap-3">
            <CheckCircle2 size={44} color="#15803D" />
            <Text className="font-bold text-lg text-on-surface">Payment Confirmed</Text>
            <Text className="text-sm text-on-surface-variant text-center">
              Receipt {receiptRef} sent to your email. Your slot is held while {barber.fullName} responds within the 30-min SLA.
            </Text>
            <View className="w-full pt-2">
              <AppButton
                label="View My Bookings"
                onPress={() => {
                  setReceiptRef(null);
                  router.replace('/(client)/bookings');
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
