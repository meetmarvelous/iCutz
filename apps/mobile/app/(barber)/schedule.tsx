import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Info, Plus, X } from 'lucide-react-native';
import { AppButton, AppHeader, IconButton, ScreenShell, TextField } from '@/components/ui';
import { useAppStore } from '@/store/app-store';

const TIME_SLOTS = ['08:00 AM', '09:00 AM', '10:00 AM', '12:00 PM', '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM'];

export default function BarberScheduleScreen() {
  const {
    weeklyHours,
    updateWeeklyHours,
    blockedDates,
    addBlockedDate,
    removeBlockedDate,
  } = useAppStore();

  const [draftHours, setDraftHours] = useState(weeklyHours);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [newBlockDate, setNewBlockDate] = useState('2026-12-20');
  const [newBlockLabel, setNewBlockLabel] = useState('Dec 20 • Full Day');
  const [savedNotice, setSavedNotice] = useState(false);

  const toggleDayOpen = (dayOfWeek: number) => {
    setDraftHours((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, isOpen: !d.isOpen } : d)),
    );
    setSavedNotice(false);
  };

  const cycleStartTime = (dayOfWeek: number) => {
    setDraftHours((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d;
        const idx = TIME_SLOTS.indexOf(d.startTime);
        const next = TIME_SLOTS[(idx + 1) % 4];
        return { ...d, startTime: next };
      }),
    );
    setSavedNotice(false);
  };

  const cycleEndTime = (dayOfWeek: number) => {
    setDraftHours((prev) =>
      prev.map((d) => {
        if (d.dayOfWeek !== dayOfWeek) return d;
        const endOptions = TIME_SLOTS.slice(4);
        const idx = endOptions.indexOf(d.endTime);
        const next = endOptions[(idx + 1) % endOptions.length];
        return { ...d, endTime: next };
      }),
    );
    setSavedNotice(false);
  };

  const handleSave = () => {
    updateWeeklyHours(draftHours);
    setSavedNotice(true);
  };

  return (
    <ScreenShell
      header={
        <AppHeader
          title="Working Hours"
          subtitle="Weekly availability & block-offs"
          rightSlot={
            <AppButton
              label="Block Time"
              variant="secondary"
              size="sm"
              fullWidth={false}
              leftIcon={<Plus size={14} color="#111111" />}
              onPress={() => setBlockModalOpen(true)}
            />
          }
        />
      }
      footer={
        <View className="px-5 py-4 gap-2">
          {savedNotice ? (
            <Text className="text-xs font-medium text-success text-center">
              Weekly availability updated.
            </Text>
          ) : null}
          <AppButton label="Save Schedule" onPress={handleSave} />
        </View>
      }
      contentContainerClassName="px-5 pt-4 pb-6 gap-6"
    >
      <View className="bg-surface-container border border-outline rounded-md p-3.5 flex-row items-start gap-2.5">
        <Info size={16} color="#6B7280" />
        <Text className="text-xs text-on-surface-variant flex-1">
          Blocking a time slot prevents new requests, but does not auto-cancel existing CONFIRMED bookings.
        </Text>
      </View>

      {/* Weekly Recurring Days */}
      <View className="gap-2.5">
        {draftHours.map((day) => (
          <View
            key={day.dayOfWeek}
            className="bg-surface-container border border-outline rounded-md p-4 gap-3"
          >
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-row items-center gap-3 min-w-0 flex-1">
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: day.isOpen }}
                  onPress={() => toggleDayOpen(day.dayOfWeek)}
                  hitSlop={8}
                  className={`w-11 h-6 rounded-full justify-center px-1 shrink-0 ${
                    day.isOpen ? 'bg-primary items-end' : 'bg-surface-container-high items-start'
                  }`}
                >
                  <View className="w-4 h-4 rounded-full bg-on-primary" />
                </Pressable>
                <Text numberOfLines={1} className="font-semibold text-sm text-on-surface">
                  {day.dayLabel}
                </Text>
              </View>

              <Text
                className={`text-xs font-medium shrink-0 ${
                  day.isOpen ? 'text-success' : 'text-on-surface-variant'
                }`}
              >
                {day.isOpen ? 'Open' : 'Closed'}
              </Text>
            </View>

            {day.isOpen ? (
              <View className="flex-row items-center gap-2 pt-2 border-t border-outline">
                <Pressable
                  onPress={() => cycleStartTime(day.dayOfWeek)}
                  hitSlop={4}
                  className="flex-1 min-h-[38px] items-center justify-center rounded-full bg-surface border border-outline px-3 py-1.5"
                >
                  <Text
                    numberOfLines={1}
                    className="text-xs font-medium text-on-surface"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {day.startTime}
                  </Text>
                </Pressable>
                <Text className="text-xs text-on-surface-variant">to</Text>
                <Pressable
                  onPress={() => cycleEndTime(day.dayOfWeek)}
                  hitSlop={4}
                  className="flex-1 min-h-[38px] items-center justify-center rounded-full bg-surface border border-outline px-3 py-1.5"
                >
                  <Text
                    numberOfLines={1}
                    className="text-xs font-medium text-on-surface"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {day.endTime}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {/* Blocked Dates */}
      <View className="gap-3">
        <Text className="font-semibold text-lg text-on-surface">Blocked Dates</Text>
        <View className="flex-row flex-wrap gap-2">
          {blockedDates.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => removeBlockedDate(item.id)}
              className="flex-row items-center gap-2 rounded-full bg-surface-container border border-outline px-3.5 py-2"
            >
              <Text className="text-xs font-medium text-on-surface">{item.label}</Text>
              <X size={13} color="#6B7280" />
            </Pressable>
          ))}
        </View>
      </View>

      {/* Add Blocked Date Modal */}
      <Modal
        visible={blockModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBlockModalOpen(false)}
      >
        <View className="flex-1 justify-center px-5 bg-black/45">
          <View className="bg-surface-container border border-outline rounded-md p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-base text-on-surface">Block Date / Hours</Text>
              <IconButton accessibilityLabel="Close" onPress={() => setBlockModalOpen(false)}>
                <X size={18} color="#111111" />
              </IconButton>
            </View>
            <TextField
              label="Date (YYYY-MM-DD)"
              value={newBlockDate}
              onChangeText={setNewBlockDate}
            />
            <TextField
              label="Display Label"
              value={newBlockLabel}
              onChangeText={setNewBlockLabel}
              placeholder="e.g. Dec 20 • 12 PM – 4 PM"
            />
            <AppButton
              label="Add Block-Off"
              onPress={() => {
                if (newBlockDate.trim() && newBlockLabel.trim()) {
                  addBlockedDate(newBlockDate.trim(), newBlockLabel.trim());
                  setBlockModalOpen(false);
                }
              }}
            />
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}
