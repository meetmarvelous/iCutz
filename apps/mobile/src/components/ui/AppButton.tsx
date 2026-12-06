import React from 'react';
import { ActivityIndicator, Platform, Pressable, Text, type PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';

export type AppButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface AppButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: AppButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'sm';
  leftIcon?: React.ReactNode;
}

export function AppButton({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  size = 'md',
  leftIcon,
  onPress,
  className = '',
  ...rest
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const containerVariant =
    variant === 'primary'
      ? 'bg-primary border border-primary'
      : variant === 'secondary'
        ? 'bg-surface-container border border-outline'
        : variant === 'danger'
          ? 'bg-error border border-error'
          : 'bg-transparent border border-transparent';

  const textVariant =
    variant === 'primary'
      ? 'text-on-primary'
      : variant === 'secondary'
        ? 'text-on-surface'
        : variant === 'danger'
          ? 'text-on-error'
          : 'text-on-surface';

  const sizeClasses = size === 'sm' ? 'min-h-[44px] px-4 py-2.5' : 'min-h-[48px] px-6 py-3';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      onPress={(e) => {
        if (isDisabled) return;
        if (Platform.OS !== 'web') {
          Haptics.selectionAsync().catch(() => {});
        }
        onPress?.(e);
      }}
      style={({ pressed }) => [
        pressed && !isDisabled ? { opacity: 0.88, transform: [{ scale: 0.985 }] } : undefined,
      ]}
      className={`flex-row items-center justify-center gap-2 rounded-full ${sizeClasses} ${containerVariant} ${
        fullWidth ? 'w-full' : ''
      } ${isDisabled ? 'opacity-50' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'secondary' || variant === 'ghost' ? '#111111' : '#FFFFFF'}
        />
      ) : (
        <>
          {leftIcon}
          <Text
            numberOfLines={1}
            className={`font-medium text-sm ${textVariant}`}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
