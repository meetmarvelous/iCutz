import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { passwordResetConfirmSchema, passwordResetRequestSchema } from '@icutz/shared';
import { AppButton, IconButton, OtpCodeInput, ScreenShell, TextField } from '@/components/ui';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<'REQUEST' | 'CONFIRM' | 'DONE'>('REQUEST');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRequestReset = () => {
    setErrorMsg(null);
    const parsed = passwordResetRequestSchema.safeParse({ identifier });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Enter email or phone number.');
      return;
    }
    setStep('CONFIRM');
  };

  const handleConfirmReset = () => {
    setErrorMsg(null);
    const parsed = passwordResetConfirmSchema.safeParse({ identifier, code, newPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check code and password.');
      return;
    }
    setStep('DONE');
  };

  return (
    <ScreenShell
      header={
        <View className="px-5 pt-4 pb-2 flex-row items-center gap-3">
          <IconButton accessibilityLabel="Go back" onPress={() => router.back()}>
            <ArrowLeft size={20} color="#111111" />
          </IconButton>
          <Text className="font-semibold text-lg text-on-surface">Reset Password</Text>
        </View>
      }
      contentContainerClassName="px-5 pt-4 pb-8 gap-6"
    >
      {step === 'REQUEST' ? (
        <View className="gap-4">
          <Text className="text-sm text-on-surface-variant">
            Enter your registered email or phone number to receive a 15-minute reset code.
          </Text>
          <TextField
            label="Email or Phone"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="you@example.com or 8034567890"
            autoCapitalize="none"
          />
          {errorMsg ? <Text className="text-xs text-error">{errorMsg}</Text> : null}
          <AppButton label="Send Reset Code" onPress={handleRequestReset} />
        </View>
      ) : step === 'CONFIRM' ? (
        <View className="gap-5">
          <Text className="text-sm text-on-surface-variant">
            Enter the 6-digit reset code sent to {identifier} (valid for 15 minutes) and choose a new password.
          </Text>
          <OtpCodeInput value={code} onChange={setCode} length={6} />
          <TextField
            label="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Minimum 8 characters"
            secureTextEntry
            autoCapitalize="none"
          />
          {errorMsg ? <Text className="text-xs text-error">{errorMsg}</Text> : null}
          <AppButton label="Update Password" onPress={handleConfirmReset} />
        </View>
      ) : (
        <View className="bg-surface-container border border-outline rounded-md p-6 items-center gap-3">
          <CheckCircle2 size={40} color="#15803D" />
          <Text className="font-semibold text-lg text-on-surface">Password Updated</Text>
          <Text className="text-sm text-on-surface-variant text-center">
            You can now sign in with your new password.
          </Text>
          <AppButton label="Back to Login" onPress={() => router.replace('/auth/login')} />
        </View>
      )}
    </ScreenShell>
  );
}
