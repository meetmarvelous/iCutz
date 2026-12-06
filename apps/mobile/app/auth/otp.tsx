import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { otpVerifySchema } from '@icutz/shared';
import { AppButton, IconButton, OtpCodeInput, ScreenShell } from '@/components/ui';
import { useAppStore } from '@/store/app-store';

export default function OtpVerificationScreen() {
  const router = useRouter();
  const { pendingAuthDraft, verifyOtpAndSignIn } = useAppStore();

  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleVerify = () => {
    setErrorMsg(null);
    const phone = pendingAuthDraft?.phone ?? '8034567890';
    const parsed = otpVerifySchema.safeParse({ phone, code });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Enter the 6-digit code.');
      return;
    }

    verifyOtpAndSignIn(code);
    if (pendingAuthDraft?.role === 'BARBER') {
      router.replace('/(barber)/studio');
    } else {
      router.replace('/(client)/explore');
    }
  };

  const formattedTimer = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-2 flex-row items-center">
          <IconButton accessibilityLabel="Go back" onPress={() => router.back()}>
            <ArrowLeft size={20} color="#111111" />
          </IconButton>
        </View>
      }
      footer={
        <View className="px-5 py-4">
          <AppButton label="Verify" disabled={code.length !== 6} onPress={handleVerify} />
        </View>
      }
      contentContainerClassName="px-5 pt-4 pb-6 gap-7"
    >
      <View className="gap-2">
        <Text className="font-bold text-2xl text-on-surface">Verify your phone</Text>
        <Text className="text-sm text-on-surface-variant">
          Enter the 6-digit code sent via SMS/WhatsApp
          {pendingAuthDraft?.phone ? ` to +234 ${pendingAuthDraft.phone}` : ''}
        </Text>
      </View>

      <View className="gap-4">
        <OtpCodeInput
          value={code}
          onChange={(val) => {
            setCode(val);
            if (errorMsg) setErrorMsg(null);
          }}
          length={6}
          autoFocus
          error={errorMsg ?? undefined}
        />

        <View className="items-center justify-center pt-1">
          {secondsLeft > 0 ? (
            <Text
              className="text-sm text-on-surface-variant"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              Resend code in {formattedTimer}
            </Text>
          ) : (
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              onPress={() => setSecondsLeft(45)}
            >
              <Text className="font-medium text-sm text-primary underline">Resend code</Text>
            </Pressable>
          )}
        </View>
      </View>
    </ScreenShell>
  );
}
