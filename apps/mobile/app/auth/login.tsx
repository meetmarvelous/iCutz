import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { authCredentialsSchema } from '@icutz/shared';
import {
  AppButton,
  IconButton,
  ScreenShell,
  SegmentedTabs,
  TextField,
  type TextFieldHandle,
} from '@/components/ui';
import { useAppStore } from '@/store/app-store';

export default function LoginScreen() {
  const router = useRouter();
  const { beginAuth, switchDemoRole } = useAppStore();

  const [role, setRole] = useState<'CLIENT' | 'BARBER'>('CLIENT');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const phoneRef = useRef<TextFieldHandle>(null);
  const passwordRef = useRef<TextFieldHandle>(null);

  const handleContinue = () => {
    setErrorMsg(null);
    const parsed = authCredentialsSchema.safeParse({
      role,
      email,
      phone,
      password,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check your details and try again.');
      return;
    }

    beginAuth({
      role,
      email: parsed.data.email,
      phone: parsed.data.phone,
      password: parsed.data.password,
    });
    router.push('/auth/otp');
  };

  return (
    <ScreenShell contentContainerClassName="px-5 py-8 justify-center gap-7">
      {/* Wordmark & Tagline */}
      <View className="gap-1">
        <Text className="font-bold text-3xl text-on-surface tracking-tight">iCutz</Text>
        <Text className="text-sm text-on-surface-variant">Grooming, booked effortlessly.</Text>
      </View>

      {/* Role Selector Pill */}
      <SegmentedTabs
        accessibilityLabel="Account role"
        value={role}
        onChange={setRole}
        options={[
          { value: 'CLIENT', label: "I'm a Client" },
          { value: 'BARBER', label: "I'm a Barber" },
        ]}
      />

      {/* Auth Form */}
      <View className="gap-4">
        <TextField
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          returnKeyType="next"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />

        <TextField
          ref={phoneRef}
          label="Phone Number"
          prefix="+234"
          value={phone}
          onChangeText={(t) => {
            setPhone(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="803 456 7890"
          keyboardType="phone-pad"
          autoComplete="tel-national"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <TextField
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Enter password"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          returnKeyType="done"
          onSubmitEditing={handleContinue}
          rightLabelSlot={
            <Pressable
              hitSlop={8}
              accessibilityRole="link"
              onPress={() => router.push('/auth/forgot-password')}
            >
              <Text className="font-medium text-xs text-on-surface-variant">Forgot password?</Text>
            </Pressable>
          }
          rightSlot={
            <IconButton
              variant="bare"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              onPress={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <EyeOff size={18} color="#6B7280" />
              ) : (
                <Eye size={18} color="#6B7280" />
              )}
            </IconButton>
          }
        />

        {errorMsg ? <Text className="text-xs font-medium text-error">{errorMsg}</Text> : null}

        <View className="pt-2">
          <AppButton label="Continue" onPress={handleContinue} />
        </View>
      </View>

      {/* Instant Role Preview Bar for Testing Client & Barber Flows */}
      <View className="pt-4 border-t border-outline gap-2.5">
        <Text className="text-xs text-on-surface-variant text-center">
          Quick Preview (Skip OTP for MVP walkthrough)
        </Text>
        <View className="flex-row gap-2">
          <View className="flex-1">
            <AppButton
              label="Client App"
              variant="secondary"
              size="sm"
              onPress={() => {
                switchDemoRole('CLIENT');
                router.replace('/(client)/explore');
              }}
            />
          </View>
          <View className="flex-1">
            <AppButton
              label="Barber Studio"
              variant="secondary"
              size="sm"
              onPress={() => {
                switchDemoRole('BARBER_VERIFIED');
                router.replace('/(barber)/studio');
              }}
            />
          </View>
        </View>
      </View>
    </ScreenShell>
  );
}
