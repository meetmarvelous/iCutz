import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BadgeCheck, Bell, ChevronDown, MapPin, SlidersHorizontal, Star, X } from 'lucide-react-native';
import { formatNairaFromKobo } from '@icutz/shared';
import { AppButton, AppHeader, BottomSheetModal, Chip, EmptyState, FilterBar, IconButton, ScreenShell } from '@/components/ui';
import { getBarberAvatarSource } from '@/lib/avatars';
import { useAppStore } from '@/store/app-store';

type FilterChipKey = 'all' | 'location' | 'availability' | 'rating';

export default function ClientExploreScreen() {
  const router = useRouter();
  const {
    cities,
    selectedCityName,
    selectedAreaName,
    setLocationFilter,
    services,
    barbers,
    trackEvent,
  } = useAppStore();

  const [activeFilter, setActiveFilter] = useState<FilterChipKey>('all');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const activeFilterCount =
    (activeFilter !== 'all' ? 1 : 0) + (selectedServiceId ? 1 : 0);

  const filteredBarbers = useMemo(() => {
    return barbers.filter((barber) => {
      // PRD 4.2A AC: only VERIFIED barbers with active availability appear
      if (!barber.isVerified || !barber.isAvailableOnline) return false;
      if (barber.city !== selectedCityName) return false;

      if (selectedServiceId && !barber.serviceIds.includes(selectedServiceId)) {
        return false;
      }

      if (activeFilter === 'location' && !barber.neighbourhood.toLowerCase().includes(selectedAreaName.toLowerCase())) {
        return false;
      }

      if (activeFilter === 'availability' && !barber.availableSlots.some((s) => !s.isBooked)) {
        return false;
      }

      if (activeFilter === 'rating' && barber.rating < 4.8) {
        return false;
      }

      return true;
    });
  }, [barbers, selectedCityName, selectedAreaName, selectedServiceId, activeFilter]);

  const clearFilters = () => {
    setActiveFilter('all');
    setSelectedServiceId(null);
    setLocationFilter('Lagos', 'Lekki');
  };

  return (
    <ScreenShell
      edges={['top', 'left', 'right']}
      header={
        <AppHeader
          title="Explore"
          subtitle={`${selectedCityName}, ${selectedAreaName}`}
          rightSlot={
            <View className="flex-row items-center gap-2">
              {isWide ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change city and area"
                  onPress={() => setFilterSheetOpen(true)}
                  hitSlop={6}
                  style={({ pressed }) => (pressed ? { opacity: 0.8 } : undefined)}
                  className="min-h-[40px] flex-row items-center gap-1.5 rounded-full bg-surface-container border border-outline px-3.5 py-2"
                >
                  <MapPin size={14} color="#B45309" />
                  <Text
                    numberOfLines={1}
                    className="text-xs text-on-surface"
                    style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                  >
                    {selectedCityName}, {selectedAreaName}
                  </Text>
                  <ChevronDown size={14} color="#6B7280" />
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filters and location"
                  onPress={() => setFilterSheetOpen(true)}
                  hitSlop={6}
                  style={({ pressed }) => (pressed ? { opacity: 0.8 } : undefined)}
                  className={`min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${
                    activeFilterCount > 0
                      ? 'bg-primary border-primary'
                      : 'bg-surface-container border-outline'
                  }`}
                >
                  <SlidersHorizontal
                    size={15}
                    color={activeFilterCount > 0 ? '#FFFFFF' : '#111111'}
                  />
                  <Text
                    numberOfLines={1}
                    className={`text-xs ${
                      activeFilterCount > 0 ? 'text-on-primary' : 'text-on-surface'
                    }`}
                    style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
                  >
                    {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
                  </Text>
                </Pressable>
              )}

              <IconButton accessibilityLabel="Notifications" onPress={() => setAlertsOpen(true)}>
                <Bell size={18} color="#111111" />
              </IconButton>
            </View>
          }
          bottomSlot={
            isWide ? (
              <FilterBar>
                <Chip
                  label="All Services"
                  selected={activeFilter === 'all' && !selectedServiceId}
                  onPress={() => {
                    setActiveFilter('all');
                    setSelectedServiceId(null);
                  }}
                />
                <Chip
                  label="Location"
                  selected={activeFilter === 'location'}
                  onPress={() => setActiveFilter(activeFilter === 'location' ? 'all' : 'location')}
                />
                <Chip
                  label="Availability"
                  selected={activeFilter === 'availability'}
                  onPress={() =>
                    setActiveFilter(activeFilter === 'availability' ? 'all' : 'availability')
                  }
                />
                <Chip
                  label="Rating 4.8+"
                  selected={activeFilter === 'rating'}
                  onPress={() => setActiveFilter(activeFilter === 'rating' ? 'all' : 'rating')}
                  leftIcon={
                    <Star
                      size={13}
                      color={activeFilter === 'rating' ? '#FFFFFF' : '#B45309'}
                      fill="#B45309"
                    />
                  }
                />
              </FilterBar>
            ) : undefined
          }
        />
      }
      contentContainerClassName="pt-4 pb-6 gap-6"
    >
      {/* Horizontal Services Strip */}
      <View className="gap-3">
        <View className="px-5">
          <Text className="font-semibold text-lg text-on-surface">Services</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12, alignItems: 'stretch' }}
        >
          {services.map((svc) => {
            const isSelected = selectedServiceId === svc.id;
            return (
              <Pressable
                key={svc.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  const nextId = isSelected ? null : svc.id;
                  setSelectedServiceId(nextId);
                  if (nextId) {
                    trackEvent('service_selected', { serviceId: svc.id });
                  }
                }}
                style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
                className={`min-w-[140px] rounded-md p-4 bg-surface-container border justify-between gap-2 ${
                  isSelected ? 'border-primary' : 'border-outline'
                }`}
              >
                <Text className="font-semibold text-sm text-on-surface">{svc.name}</Text>
                <Text
                  className="font-sans text-sm text-on-surface-variant"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {formatNairaFromKobo(svc.basePriceKobo)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Verified Barbers List */}
      <View className="px-5 gap-3">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-semibold text-lg text-on-surface">Verified Barbers</Text>
          <Text
            className="font-sans text-xs text-on-surface-variant"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {filteredBarbers.length} nearby
          </Text>
        </View>

        {filteredBarbers.length === 0 ? (
          <EmptyState
            title="No barbers match these filters"
            description="Try clearing your rating, location, or service filter to view verified barbers nearby."
            ctaLabel="Clear Filters"
            onCtaPress={clearFilters}
          />
        ) : (
          <View className="gap-3">
            {filteredBarbers.map((barber) => (
              <View
                key={barber.id}
                className="bg-surface-container border border-outline rounded-md p-4 gap-3"
              >
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/barber/[id]',
                      params: {
                        id: barber.id,
                        preselectedServiceId: selectedServiceId ?? '',
                      },
                    })
                  }
                  className="flex-row items-center gap-3"
                >
                  <Image
                    source={getBarberAvatarSource(barber.avatarKey)}
                    className="w-12 h-12 rounded-full border border-outline"
                  />
                  <View className="flex-1 gap-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="font-semibold text-base text-on-surface">
                        {barber.fullName}
                      </Text>
                      {barber.isVerified ? <BadgeCheck size={15} color="#B45309" /> : null}
                    </View>
                    <View className="flex-row items-center gap-1">
                      <Star size={14} color="#B45309" fill="#B45309" />
                      <Text
                        className="font-medium text-xs text-on-surface"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {barber.rating.toFixed(1)}
                      </Text>
                      <Text
                        className="font-sans text-xs text-on-surface-variant"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        ({barber.reviewCount}) · {barber.neighbourhood}
                      </Text>
                    </View>
                  </View>
                </Pressable>

                <View className="flex-row items-center justify-between pt-3 border-t border-outline">
                  <View className="rounded-full bg-surface-container-low px-3 py-1.5">
                    <Text
                      className="font-medium text-xs text-on-surface"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {barber.nextAvailableSlotLabel}
                    </Text>
                  </View>
                  <AppButton
                    label="Book"
                    size="sm"
                    fullWidth={false}
                    onPress={() =>
                      router.push({
                        pathname: '/barber/[id]',
                        params: {
                          id: barber.id,
                          preselectedServiceId: selectedServiceId ?? '',
                        },
                      })
                    }
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Filters & Location Bottom Sheet */}
      <BottomSheetModal
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filters & Location"
      >
        <View className="gap-2.5">
          <Text className="font-semibold text-sm text-on-surface">Quick Filters</Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="All Services"
              selected={activeFilter === 'all' && !selectedServiceId}
              onPress={() => {
                setActiveFilter('all');
                setSelectedServiceId(null);
              }}
            />
            <Chip
              label="My Area Only"
              selected={activeFilter === 'location'}
              onPress={() => setActiveFilter(activeFilter === 'location' ? 'all' : 'location')}
            />
            <Chip
              label="Available Today"
              selected={activeFilter === 'availability'}
              onPress={() =>
                setActiveFilter(activeFilter === 'availability' ? 'all' : 'availability')
              }
            />
            <Chip
              label="Rating 4.8+"
              selected={activeFilter === 'rating'}
              onPress={() => setActiveFilter(activeFilter === 'rating' ? 'all' : 'rating')}
              leftIcon={
                <Star
                  size={13}
                  color={activeFilter === 'rating' ? '#FFFFFF' : '#B45309'}
                  fill="#B45309"
                />
              }
            />
          </View>
        </View>

        <View className="gap-3 pt-2 border-t border-outline">
          <Text className="font-semibold text-sm text-on-surface">City &amp; Neighbourhood</Text>
          {cities
            .filter((c) => c.isActive)
            .map((city) => (
              <View key={city.id} className="gap-2">
                <Text className="text-xs font-medium text-on-surface-variant">{city.name}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {city.areas.map((area) => {
                    const shortArea = area.split(' ')[0];
                    const isSelected =
                      selectedCityName === city.name && selectedAreaName === shortArea;
                    return (
                      <Chip
                        key={area}
                        label={area}
                        selected={isSelected}
                        onPress={() => setLocationFilter(city.name, shortArea)}
                      />
                    );
                  })}
                </View>
              </View>
            ))}
        </View>

        <View className="flex-row gap-2 pt-2">
          <View className="flex-1">
            <AppButton
              label="Reset"
              variant="secondary"
              size="sm"
              onPress={() => {
                clearFilters();
                setFilterSheetOpen(false);
              }}
            />
          </View>
          <View className="flex-1">
            <AppButton
              label={`Show ${filteredBarbers.length} Barbers`}
              size="sm"
              onPress={() => setFilterSheetOpen(false)}
            />
          </View>
        </View>
      </BottomSheetModal>

      {/* Notifications Modal */}
      <Modal
        visible={alertsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAlertsOpen(false)}
      >
        <View className="flex-1 justify-center px-5 bg-black/40">
          <View className="bg-surface-container border border-outline rounded-md p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-base text-on-surface">Notifications</Text>
              <IconButton accessibilityLabel="Close notifications" onPress={() => setAlertsOpen(false)}>
                <X size={18} color="#111111" />
              </IconButton>
            </View>
            <View className="bg-surface border border-outline rounded-md p-3.5 gap-1">
              <Text className="font-medium text-sm text-on-surface">Booking Confirmed</Text>
              <Text className="text-xs text-on-surface-variant">
                Tunde Adeyemi accepted your session. Check your Bookings tab for your 4-digit check-in PIN.
              </Text>
            </View>
            <AppButton label="Close" variant="secondary" onPress={() => setAlertsOpen(false)} />
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
