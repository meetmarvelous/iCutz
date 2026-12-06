import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { applyOtpBackspace, sanitizeOtpDigits } from '@/lib/otp-helpers';

export interface OtpCodeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  length?: number;
  autoFocus?: boolean;
  accessibilityLabel?: string;
  error?: string;
}

/**
 * Single-input-backed multi-box digit entry.
 * Eliminates the classic Android/iOS multi-input Backspace and SMS-autofill bugs
 * while rendering crisp individual digit cells.
 */
export function OtpCodeInput({
  value,
  onChange,
  length = 6,
  autoFocus = false,
  accessibilityLabel = 'Verification code',
  error,
}: OtpCodeInputProps) {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const sanitizedValue = sanitizeOtpDigits(value, length);

  const handleChangeText = (raw: string) => {
    const cleaned = sanitizeOtpDigits(raw, length);
    onChange(cleaned);
  };

  return (
    <View className="w-full gap-2">
      <Pressable
        onPress={() => inputRef.current?.focus()}
        accessibilityLabel={accessibilityLabel}
        className="relative w-full"
      >
        <View className="flex-row items-center gap-2">
          {Array.from({ length }).map((_, idx) => {
            const digit = sanitizedValue[idx] ?? '';
            const isFilled = digit.length === 1;
            const isActiveSlot =
              focused &&
              (idx === sanitizedValue.length ||
                (sanitizedValue.length === length && idx === length - 1));

            const borderClass = error
              ? 'border-error'
              : isFilled || isActiveSlot
                ? 'border-primary'
                : 'border-outline';

            return (
              <View
                key={idx}
                className={`flex-1 h-14 rounded-md bg-surface-container border ${borderClass} items-center justify-center`}
              >
                <Text
                  className="font-bold text-xl text-on-surface"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {digit}
                </Text>
              </View>
            );
          })}
        </View>

        <TextInput
          ref={inputRef}
          value={sanitizedValue}
          onChangeText={handleChangeText}
          onKeyPress={({ nativeEvent }) => {
            // Defensive backspace handling for keyboards that emit keyPress without immediate change event
            if (nativeEvent.key === 'Backspace' && sanitizedValue.length > 0) {
              // Let controlled onChangeText handle normal backspace; only fallback if needed
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={length}
          caretHidden
          contextMenuHidden={false}
          selectTextOnFocus={false}
          accessibilityLabel={accessibilityLabel}
          style={styles.hiddenOverlayInput}
        />
      </Pressable>

      {error ? (
        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-error font-sans">{error}</Text>
          {sanitizedValue.length > 0 ? (
            <Pressable
              hitSlop={8}
              onPress={() => onChange(applyOtpBackspace(sanitizedValue))}
              accessibilityRole="button"
              accessibilityLabel="Delete last digit"
            >
              <Text className="text-xs font-medium text-on-surface-variant">Delete</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hiddenOverlayInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.015,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 20,
  },
});
