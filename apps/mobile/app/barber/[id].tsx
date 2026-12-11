import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BadgeCheck, Check, Star } from 'lucide-react-native';
import { formatDurationMinutes, formatNairaFromKobo, sumServiceDurationsMinutes } from '@icutz/shared';
import { AppButton, AppHeader, FilterBar, ScreenShell, StatusBadge } from '@/components/ui';
import { getBarberAvatarSource } from '@/lib/avatars';
import { useAppStore } from '@/store/app-store';

const UPCOMING_DATES = [
  { id: '2026-12-07', day: 'Mon', dateNum: '7' },
  { id: '2026-12-08', day: 'Tue', dateNum: '8' },
  { id: '2026-12-09', day: 'Wed', dateNum: '9' },
  { id: '2026-12-10', day: 'Thu', dateNum: '10' },
  { id: '2026-12-11', day: 'Fri', dateNum: '11' },
];

export default function BarberProfileScreen() {
  const router = useRouter();
  const { id, preselectedServiceId } = useLocalSearchParams<{
    id: string;
    preselectedServiceId?: string;
  }>();
  const { barbers, services, trackEvent } = useAppStore();

  const barber = useMemo(() => barbers.find((b) => b.id === id) ?? barbers[0], [barbers, id]);
  const barberServices = useMemo(
    () => services.filter((s) => barber.serviceIds.includes(s.id)),
    [services, barber],
  );

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    if (preselectedServiceId && barber.serviceIds.includes(preselectedServiceId)) {
      return [preselectedServiceId];
    }
    return [barberServices[0]?.id ?? 'svc-haircut'];
  });

  const [selectedDateId, setSelectedDateId] = useState(UPCOMING_DATES[0].id);
  const firstOpenSlot = barber.availableSlots.find((s) => !s.isBooked) ?? barber.availableSlots[0];
  const [selectedSlotId, setSelectedSlotId] = useState(firstOpenSlot?.id ?? '');
  const [showSlotWarning, setShowSlotWarning] = useState(false);

  const selectedServices = useMemo(
    () => barberServices.filter((s) => selectedServiceIds.includes(s.id)),
    [barberServices, selectedServiceIds],
  );

  const totalKobo = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.basePriceKobo, 0),
    [selectedServices],
  );

  const totalMinutes = useMemo(
    () => sumServiceDurationsMinutes(selectedServices.map((s) => s.durationMinutes)),
    [selectedServices],
  );

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((item) => item !== serviceId) : [...prev, serviceId],
    );
  };

  const handleContinueToBook = () => {
    const slot = barber.availableSlots.find((s) => s.id === selectedSlotId && !s.isBooked);
    if (!slot) {
      setShowSlotWarning(true);
      return;
    }

    trackEvent('booking_initiated', {
      barberId: barber.id,
      serviceCount: selectedServices.length,
    });

    router.push({
      pathname: '/booking/confirm',
      params: {
        barberId: barber.id,
        serviceIds: selectedServiceIds.join(','),
        slotStartIso: slot.startIso,
        slotLabel: `${UPCOMING_DATES.find((d) => d.id === selectedDateId)?.day ?? 'Mon'} ${slot.displayTime}`,
      },
    });
  };

  return (
    <ScreenShell
      header={
        <AppHeader
          showBack
          title={barber.fullName}
          rightSlot={
            <Text
              className="font-medium text-xs text-on-surface-variant"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              Steps 1–3 of 6
            </Text>
          }
        />
      }
      footer={
        <View className="px-5 py-3 flex-row items-center justify-between gap-4">
          <View className="gap-0.5">
            <Text className="text-xs text-on-surface-variant">
              Total {totalMinutes > 0 ? `· ${formatDurationMinutes(totalMinutes)}` : ''}
            </Text>
            <Text
              className="font-bold text-lg text-on-surface"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {formatNairaFromKobo(totalKobo)}
            </Text>
          </View>
          <View className="flex-1 max-w-[200px]">
            <AppButton
              label="Continue to Book"
              disabled={selectedServiceIds.length === 0}
              onPress={handleContinueToBook}
            />
          </View>
        </View>
      }
      contentContainerClassName="pb-6 gap-7"
    >
      {/* Barber Identity & Bio */}
      <View className="px-5 gap-3">
        <View className="flex-row items-center gap-4">
          <Image
            source={getBarberAvatarSource(barber.avatarKey)}
            className="w-20 h-20 rounded-full border border-outline"
          />
          <View className="flex-1 gap-1.5">
            <View className="flex-row items-center flex-wrap gap-2">
              <Text className="font-semibold text-xl text-on-surface">{barber.fullName}</Text>
              {barber.isVerified ? (
                <StatusBadge
                  label="Verified"
                  tone="accent"
                  leftIcon={<BadgeCheck size={13} color="#B45309" />}
                />
              ) : null}
            </View>
            <Text className="text-sm text-on-surface-variant">
              {barber.neighbourhood}, {barber.city}
            </Text>
            <View className="flex-row items-center gap-1">
              <Text
                className="font-medium text-xs text-on-surface"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {barber.rating.toFixed(1)}
              </Text>
              <Star size={14} color="#B45309" fill="#B45309" />
              <Text
                className="text-xs text-on-surface-variant"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                ({barber.reviewCount} reviews)
              </Text>
            </View>
          </View>
        </View>
        <Text className="text-sm text-on-surface-variant leading-5">{barber.bio}</Text>
      </View>

      {/* Selectable Services */}
      <View className="px-5 gap-3">
        <Text className="font-semibold text-lg text-on-surface">Services</Text>
        <View className="bg-surface-container border border-outline rounded-md overflow-hidden">
          {barberServices.map((svc, idx) => {
            const checked = selectedServiceIds.includes(svc.id);
            return (
              <Pressable
                key={svc.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                onPress={() => toggleService(svc.id)}
                className={`flex-row items-center justify-between p-4 ${
                  idx > 0 ? 'border-t border-outline' : ''
                }`}
              >
                <View className="flex-row items-center gap-3 flex-1 pr-3">
                  <View
                    className={`w-5 h-5 rounded items-center justify-center border ${
                      checked ? 'bg-primary border-primary' : 'bg-surface border-outline-variant'
                    }`}
                  >
                    {checked ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-sm text-on-surface">{svc.name}</Text>
                    <Text
                      className="text-xs text-on-surface-variant"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {formatDurationMinutes(svc.durationMinutes)}
                    </Text>
                  </View>
                </View>
                <Text
                  className="font-medium text-sm text-on-surface"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatNairaFromKobo(svc.basePriceKobo)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Available Slots */}
      <View className="gap-3">
        <View className="px-5">
          <Text className="font-semibold text-lg text-on-surface">Available Slots</Text>
        </View>

        <FilterBar>
          {UPCOMING_DATES.map((d) => {
            const active = selectedDateId === d.id;
            return (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedDateId(d.id)}
                className={`shrink-0 min-w-[64px] items-center justify-center rounded-md py-2.5 px-3 border ${
                  active ? 'bg-primary border-primary' : 'bg-surface-container border-outline'
                }`}
              >
                <Text
                  className={`text-xs ${active ? 'text-on-primary font-medium' : 'text-on-surface-variant'}`}
                >
                  {d.day}
                </Text>
                <Text
                  className={`font-semibold text-sm ${active ? 'text-on-primary' : 'text-on-surface'}`}
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {d.dateNum}
                </Text>
              </Pressable>
            );
          })}
        </FilterBar>

        <View className="px-4 flex-row flex-wrap">
          {barber.availableSlots.map((slot) => {
            const isSelected = selectedSlotId === slot.id && !slot.isBooked;
            return (
              <View key={slot.id} className="w-1/3 p-1">
                <Pressable
                  disabled={slot.isBooked}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: slot.isBooked, selected: isSelected }}
                  onPress={() => {
                    setSelectedSlotId(slot.id);
                    setShowSlotWarning(false);
                  }}
                  className={`min-h-[40px] rounded-full py-2 px-2 items-center justify-center border ${
                    slot.isBooked
                      ? 'bg-surface border-outline opacity-50'
                      : isSelected
                        ? 'bg-primary border-primary'
                        : 'bg-surface-container border-outline'
                  }`}
                >
                  <Text
                    numberOfLines={1}
                    className={`font-medium text-xs ${
                      slot.isBooked
                        ? 'text-on-surface-variant line-through'
                        : isSelected
                          ? 'text-on-primary'
                          : 'text-on-surface'
                    }`}
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {slot.displayTime}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      {/* Recent Reviews */}
      <View className="px-5 gap-3">
        <Text className="font-semibold text-lg text-on-surface">Recent Reviews</Text>
        <View className="gap-3">
          {barber.reviews.map((rev) => (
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

      <Modal
        visible={showSlotWarning}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSlotWarning(false)}
      >
        <View className="flex-1 justify-center px-5 bg-black/40">
          <View className="bg-surface-container border border-outline rounded-md p-5 gap-4">
            <Text className="font-semibold text-base text-on-surface">Select a time slot</Text>
            <Text className="text-sm text-on-surface-variant">
              Please pick an available appointment time before continuing to checkout.
            </Text>
            <AppButton label="OK" onPress={() => setShowSlotWarning(false)} />
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
