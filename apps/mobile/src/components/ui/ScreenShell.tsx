import React from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

export interface ScreenShellProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  scrollable?: boolean;
  keyboardAware?: boolean;
  edges?: Edge[];
  contentContainerClassName?: string;
}

/**
 * Shared safe-area, responsive max-width, and keyboard-safe screen wrapper.
 * Ensures inputs never hide under the keyboard and buttons trigger on the first tap.
 */
export function ScreenShell({
  children,
  header,
  footer,
  scrollable = true,
  keyboardAware = true,
  edges = ['top', 'left', 'right'],
  contentContainerClassName = '',
}: ScreenShellProps) {
  const innerContent = (
    <View className="w-full max-w-lg self-center flex-1">{children}</View>
  );

  return (
    <SafeAreaView edges={edges} className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {header ? (
          <View className="w-full max-w-lg self-center bg-surface z-10">{header}</View>
        ) : null}

        {scrollable ? (
          keyboardAware && Platform.OS !== 'web' ? (
            <KeyboardAwareScrollView
              className="flex-1"
              bottomOffset={24}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1 }}
            >
              <View className={`w-full max-w-lg self-center flex-1 ${contentContainerClassName}`}>
                {children}
              </View>
            </KeyboardAwareScrollView>
          ) : (
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ flexGrow: 1 }}
            >
              <View className={`w-full max-w-lg self-center flex-1 ${contentContainerClassName}`}>
                {children}
              </View>
            </ScrollView>
          )
        ) : (
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Keyboard.dismiss();
            }}
            accessible={false}
            className="flex-1"
          >
            {innerContent}
          </Pressable>
        )}

        {footer ? (
          <View className="w-full max-w-lg self-center bg-surface-container border-t border-outline">
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
