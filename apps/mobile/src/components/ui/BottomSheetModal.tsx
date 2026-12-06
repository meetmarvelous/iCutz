import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { IconButton } from './IconButton';

export interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  titleLeft?: React.ReactNode;
  children: React.ReactNode;
}

export function BottomSheetModal({
  visible,
  onClose,
  title,
  titleLeft,
  children,
}: BottomSheetModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/45"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="bg-surface-container rounded-t-2xl max-h-[85%] w-full max-w-lg self-center">
          <View className="px-5 pt-5 pb-3 flex-row items-center justify-between border-b border-outline">
            <View className="flex-row items-center gap-2 flex-1 pr-2">
              {titleLeft}
              <Text className="font-semibold text-base text-on-surface">{title}</Text>
            </View>
            <IconButton accessibilityLabel="Close" onPress={onClose}>
              <X size={18} color="#111111" />
            </IconButton>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            contentContainerStyle={{ padding: 20, gap: 16 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
