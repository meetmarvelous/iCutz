import React from 'react';
import { Text, View } from 'react-native';
import { AppButton } from './AppButton';

export function EmptyState({
  icon,
  title,
  description,
  ctaLabel,
  onCtaPress,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  onCtaPress?: () => void;
}) {
  return (
    <View className="bg-surface-container border border-outline rounded-md p-6 items-center justify-center gap-3">
      {icon}
      <Text className="font-semibold text-base text-on-surface text-center">{title}</Text>
      <Text className="font-sans text-sm text-on-surface-variant text-center">{description}</Text>
      {ctaLabel && onCtaPress ? (
        <View className="pt-1">
          <AppButton label={ctaLabel} variant="secondary" fullWidth={false} size="sm" onPress={onCtaPress} />
        </View>
      ) : null}
    </View>
  );
}
