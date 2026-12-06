import React from 'react';
import { Pressable, type PressableProps } from 'react-native';

export interface IconButtonProps extends PressableProps {
  accessibilityLabel: string;
  children: React.ReactNode;
  variant?: 'outlined' | 'bare';
}

export function IconButton({
  accessibilityLabel,
  children,
  variant = 'outlined',
  disabled,
  className = '',
  ...rest
}: IconButtonProps) {
  const baseVariant =
    variant === 'outlined'
      ? 'bg-surface-container border border-outline'
      : 'bg-transparent border border-transparent';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={({ pressed }) => [
        pressed && !disabled ? { opacity: 0.75, transform: [{ scale: 0.96 }] } : undefined,
      ]}
      className={`w-11 h-11 rounded-full items-center justify-center ${baseVariant} ${
        disabled ? 'opacity-40' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Pressable>
  );
}
