import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from './IconButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  bottomSlot?: React.ReactNode;
  compact?: boolean;
}

/**
 * Consistent sticky mobile app header used across all Client, Barber, and Auth screens.
 * Standardizes page title scale, padding, hairline divider, back button, and secondary bar slot.
 */
export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightSlot,
  bottomSlot,
  compact = false,
}: AppHeaderProps) {
  const router = useRouter();

  return (
    <View className="bg-surface border-b border-outline">
      <View className="px-5 pt-3 pb-3 flex-row items-center justify-between gap-3 min-h-[60px]">
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          {showBack ? (
            <IconButton
              accessibilityLabel="Go back"
              onPress={onBack ?? (() => router.back())}
            >
              <ArrowLeft size={20} color="#111111" />
            </IconButton>
          ) : null}

          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={1}
              className={`text-on-surface tracking-tight ${
                compact || showBack ? 'text-lg' : 'text-[22px] leading-7'
              }`}
              style={{
                fontFamily:
                  compact || showBack
                    ? 'PlusJakartaSans_600SemiBold'
                    : 'PlusJakartaSans_700Bold',
              }}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                numberOfLines={1}
                className="text-xs text-on-surface-variant mt-0.5"
                style={{ fontFamily: 'PlusJakartaSans_400Regular' }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        {rightSlot ? <View className="shrink-0">{rightSlot}</View> : null}
      </View>

      {bottomSlot ? <View className="pb-3">{bottomSlot}</View> : null}
    </View>
  );
}
