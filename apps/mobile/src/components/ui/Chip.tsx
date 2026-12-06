import React from 'react';
import { Pressable, Text, View } from 'react-native';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  leftIcon?: React.ReactNode;
}

export function Chip({ label, selected = false, onPress, leftIcon }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
      className={`shrink-0 min-h-[36px] flex-row items-center justify-center gap-1.5 rounded-full px-4 py-2 border ${
        selected
          ? 'bg-primary border-primary'
          : 'bg-surface-container border-outline'
      }`}
    >
      {leftIcon}
      <Text
        numberOfLines={1}
        className={`text-xs ${selected ? 'text-on-primary' : 'text-on-surface'}`}
        style={{ fontFamily: 'PlusJakartaSans_500Medium' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={`bg-surface-container border border-outline rounded-md p-4 ${className}`}>
      {children}
    </View>
  );
}

export type BadgeTone = 'neutral' | 'primary' | 'accent' | 'success' | 'error';

export function StatusBadge({
  label,
  tone = 'neutral',
  leftIcon,
}: {
  label: string;
  tone?: BadgeTone;
  leftIcon?: React.ReactNode;
}) {
  const toneStyle =
    tone === 'primary'
      ? 'bg-primary border-primary'
      : tone === 'accent'
        ? 'bg-accent-container border-accent-container'
        : tone === 'success'
          ? 'bg-surface border-outline'
          : tone === 'error'
            ? 'bg-error border-error'
            : 'bg-surface-container-low border-outline';

  const textStyle =
    tone === 'primary'
      ? 'text-on-primary'
      : tone === 'accent'
        ? 'text-on-accent-container'
        : tone === 'success'
          ? 'text-success'
          : tone === 'error'
            ? 'text-on-error'
            : 'text-on-surface';

  return (
    <View className={`flex-row items-center gap-1 rounded-full border px-3 py-1 self-start ${toneStyle}`}>
      {leftIcon}
      <Text className={`font-medium text-xs ${textStyle}`} style={{ fontVariant: ['tabular-nums'] }}>
        {label}
      </Text>
    </View>
  );
}
