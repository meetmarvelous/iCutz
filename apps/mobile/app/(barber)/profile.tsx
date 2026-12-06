import React from 'react';
import { Image, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BadgeCheck, FileCheck2, LogOut, UserCheck } from 'lucide-react-native';
import { AppButton, ScreenShell, StatusBadge } from '@/components/ui';
import { getBarberAvatarSource } from '@/lib/avatars';
import { useAppStore } from '@/store/app-store';

export default function BarberProfileScreen() {
  const router = useRouter();
  const { session, kycApplication, switchDemoRole, logout } = useAppStore();

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-3">
          <Text className="font-bold text-2xl text-on-surface">Barber Profile</Text>
        </View>
      }
      contentContainerClassName="px-5 pt-2 pb-8 gap-5"
    >
      <View className="bg-surface-container border border-outline rounded-md p-4 flex-row items-center gap-4">
        <Image
          source={getBarberAvatarSource('tunde')}
          className="w-16 h-16 rounded-full border border-outline"
        />
        <View className="flex-1 gap-1">
          <Text className="font-semibold text-lg text-on-surface">
            {session?.fullName ?? 'Tunde Adeyemi'}
          </Text>
          <Text className="text-xs text-on-surface-variant">{kycApplication.salonAddress}</Text>
          <StatusBadge
            label={session?.role === 'BARBER_PENDING' ? 'Pending KYC' : 'Verified Barber'}
            tone={session?.role === 'BARBER_PENDING' ? 'accent' : 'success'}
            leftIcon={<BadgeCheck size={12} color={session?.role === 'BARBER_PENDING' ? '#B45309' : '#15803D'} />}
          />
        </View>
      </View>

      <AppButton
        label="Manage KYC & Verification"
        variant="secondary"
        leftIcon={<FileCheck2 size={16} color="#111111" />}
        onPress={() => router.push('/(barber)/kyc')}
      />

      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <View className="flex-row items-center gap-2">
          <UserCheck size={16} color="#111111" />
          <Text className="font-semibold text-sm text-on-surface">Switch App Mode (Preview)</Text>
        </View>
        <AppButton
          label="Switch to Client App"
          variant="secondary"
          size="sm"
          onPress={() => {
            switchDemoRole('CLIENT');
            router.replace('/(client)/explore');
          }}
        />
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
