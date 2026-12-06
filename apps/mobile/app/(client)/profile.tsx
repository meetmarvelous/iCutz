import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BadgeCheck, LogOut, Scissors, ShieldCheck } from 'lucide-react-native';
import { AppButton, ScreenShell, StatusBadge } from '@/components/ui';
import { useAppStore } from '@/store/app-store';

export default function ClientProfileScreen() {
  const router = useRouter();
  const { session, switchDemoRole, logout, analyticsLog } = useAppStore();

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-3">
          <Text className="font-bold text-2xl text-on-surface">Profile</Text>
        </View>
      }
      contentContainerClassName="px-5 pt-2 pb-8 gap-5"
    >
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <View className="flex-row items-center justify-between">
          <View className="gap-1">
            <Text className="font-semibold text-lg text-on-surface">
              {session?.fullName ?? 'Dapo Oluwaseun'}
            </Text>
            <Text className="text-sm text-on-surface-variant">
              {session?.email ?? 'dapo@icutz.ng'}
            </Text>
            <Text
              className="text-xs text-on-surface-variant"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              +234 {session?.phone ?? '803 456 7890'}
            </Text>
          </View>
          <StatusBadge
            label="Phone Verified"
            tone="success"
            leftIcon={<BadgeCheck size={13} color="#15803D" />}
          />
        </View>
      </View>

      {/* Role Switcher for QA / Testing Both Sides of Single Mobile App */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <View className="flex-row items-center gap-2">
          <Scissors size={16} color="#111111" />
          <Text className="font-semibold text-sm text-on-surface">Switch App Mode (Preview)</Text>
        </View>
        <Text className="text-xs text-on-surface-variant">
          iCutz runs Client and Barber roles inside one app with strict RBAC. Switch roles to test Barber workflows:
        </Text>
        <View className="gap-2">
          <AppButton
            label="Open Verified Barber Studio"
            variant="secondary"
            size="sm"
            onPress={() => {
              switchDemoRole('BARBER_VERIFIED');
              router.replace('/(barber)/studio');
            }}
          />
          <AppButton
            label="Open Pending Barber KYC Onboarding"
            variant="secondary"
            size="sm"
            onPress={() => {
              switchDemoRole('BARBER_PENDING');
              router.replace('/(barber)/kyc');
            }}
          />
        </View>
      </View>

      <View className="bg-surface-container border border-outline rounded-md p-4 gap-2">
        <View className="flex-row items-center gap-2">
          <ShieldCheck size={15} color="#6B7280" />
          <Text className="font-semibold text-xs text-on-surface">
            Instrumented Events ({analyticsLog.length})
          </Text>
        </View>
        <Text className="text-xs text-on-surface-variant">
          {analyticsLog.length > 0
            ? `Latest: ${analyticsLog[0].event}`
            : 'Events log automatically as you browse services, book, and pay.'}
        </Text>
      </View>

      <AppButton
        label="Sign Out"
        variant="secondary"
        leftIcon={<LogOut size={16} color="#111111" />}
        onPress={() => {
          logout();
          router.replace('/auth/login');
        }}
      />
    </ScreenShell>
  );
}
