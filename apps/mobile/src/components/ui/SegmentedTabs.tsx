import React from 'react';
import { Pressable, Text, View } from 'react-native';

export interface SegmentedTabOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string> {
  options: readonly SegmentedTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  accessibilityLabel?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedTabsProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="flex-row items-center gap-1 p-1 bg-surface-container border border-outline rounded-full"
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(opt.value)}
            style={({ pressed }) => (pressed ? { opacity: 0.85 } : undefined)}
            className={`flex-1 rounded-full py-2.5 px-3 items-center justify-center ${
              selected ? 'bg-primary' : 'bg-transparent'
            }`}
          >
            <Text
              numberOfLines={1}
              className={`font-medium text-xs ${
                selected ? 'text-on-primary' : 'text-on-surface-variant'
              }`}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
