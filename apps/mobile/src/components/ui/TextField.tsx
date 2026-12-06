import React, { forwardRef, useState } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  prefix?: string;
  rightSlot?: React.ReactNode;
  error?: string;
  helperText?: string;
  rightLabelSlot?: React.ReactNode;
}

export type TextFieldHandle = React.ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextFieldHandle, TextFieldProps>(function TextField(
  {
    label,
    prefix,
    rightSlot,
    error,
    helperText,
    rightLabelSlot,
    multiline,
    style,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);

  const borderClass = error
    ? 'border-error'
    : focused
      ? 'border-primary'
      : 'border-outline';

  return (
    <View className="w-full gap-1.5">
      {(label || rightLabelSlot) && (
        <View className="flex-row items-center justify-between gap-2">
          {label ? <Text className="font-medium text-xs text-on-surface">{label}</Text> : <View />}
          {rightLabelSlot}
        </View>
      )}

      <View
        className={`flex-row items-center rounded-md bg-surface-container border ${borderClass} overflow-hidden ${
          multiline ? 'min-h-[88px] items-start' : 'min-h-[48px]'
        }`}
      >
        {prefix ? (
          <View className="pl-4 pr-3 py-3 border-r border-outline justify-center">
            <Text className="font-medium text-xs text-on-surface" style={{ fontVariant: ['tabular-nums'] }}>
              {prefix}
            </Text>
          </View>
        ) : null}

        <TextInput
          ref={ref}
          placeholderTextColor="#6B7280"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`flex-1 px-4 text-sm text-on-surface font-sans ${
            multiline ? 'py-3 min-h-[84px]' : 'py-3'
          }`}
          style={[{ fontVariant: ['tabular-nums'] }, style]}
          {...rest}
        />

        {rightSlot ? <View className="pr-1.5 justify-center">{rightSlot}</View> : null}
      </View>

      {error ? (
        <Text className="text-xs text-error font-sans">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-on-surface-variant font-sans">{helperText}</Text>
      ) : null}
    </View>
  );
});
