import React from 'react';
import { ScrollView, View } from 'react-native';

export interface FilterBarProps {
  children: React.ReactNode;
  variant?: 'scroll' | 'padded';
}

/**
 * Consistent secondary navbar/filter bar container.
 * Uses flexGrow: 0 so horizontal scroll strips never collapse or stretch inside vertical ScrollViews.
 */
export function FilterBar({ children, variant = 'scroll' }: FilterBarProps) {
  if (variant === 'padded') {
    return <View className="px-5">{children}</View>;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        gap: 8,
        alignItems: 'center',
      }}
    >
      {children}
    </ScrollView>
  );
}
