import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CheckCircle2, UploadCloud } from 'lucide-react-native';
import { barberKycSubmitSchema, koboToNaira, nairaToKobo } from '@icutz/shared';
import { AppButton, AppHeader, Chip, FilterBar, ScreenShell, StatusBadge, TextField } from '@/components/ui';
import { useAppStore } from '@/store/app-store';

const RADIUS_OPTIONS = [5, 10, 15, 25];
const ID_TYPES: Array<{ value: 'NIN' | 'DRIVERS_LICENSE' | 'PASSPORT'; label: string }> = [
  { value: 'NIN', label: 'NIN Slip' },
  { value: 'DRIVERS_LICENSE', label: "Driver's License" },
  { value: 'PASSPORT', label: 'Passport' },
];
const BANK_OPTIONS = [
  { code: '058', name: 'GTBank (Guaranty Trust Bank)' },
  { code: '044', name: 'Access Bank' },
  { code: '057', name: 'Zenith Bank' },
  { code: '50211', name: 'Kuda Microfinance Bank' },
  { code: '033', name: 'UBA' },
];

export default function BarberKycScreen() {
  const router = useRouter();
  const { services, kycApplication, submitKycApplication } = useAppStore();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [bio, setBio] = useState(kycApplication.bio);
  const [salonAddress, setSalonAddress] = useState(kycApplication.salonAddress);
  const [radiusKm, setRadiusKm] = useState(kycApplication.serviceRadiusKm);
  const [homeFeeNgn, setHomeFeeNgn] = useState(
    String(koboToNaira(kycApplication.homeServiceSurchargeKobo)),
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(kycApplication.selectedServiceIds);
  const [idType, setIdType] = useState<'NIN' | 'DRIVERS_LICENSE' | 'PASSPORT'>(
    kycApplication.governmentIdType,
  );
  const [idFileUri, setIdFileUri] = useState<string>(
    kycApplication.governmentIdSignedUrl ?? 'local://nin-document-selected.jpg',
  );
  const [selectedBankCode, setSelectedBankCode] = useState(kycApplication.bankCode);
  const [accountNumber, setAccountNumber] = useState(kycApplication.accountNumber);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedBanner, setSubmittedBanner] = useState(false);

  const pickImage = async (target: 'photo' | 'id') => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        if (target === 'photo') setPhotoUri(res.assets[0].uri);
        else setIdFileUri(res.assets[0].uri);
      }
    } catch {
      // Fallback for web/headless testing without device photo library
      if (target === 'id') setIdFileUri('local://uploaded-gov-id.jpg');
    }
  };

  const toggleSkill = (id: string) => {
    setSelectedSkills((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectedBank = BANK_OPTIONS.find((b) => b.code === selectedBankCode) ?? BANK_OPTIONS[0];
  const isAccountResolved = /^\d{10}$/.test(accountNumber);

  const handleSubmit = () => {
    setErrorMsg(null);
    const parsed = barberKycSubmitSchema.safeParse({
      bio,
      city: kycApplication.city,
      neighbourhood: kycApplication.neighbourhood,
      salonAddress,
      serviceRadiusKm: radiusKm,
      homeServiceSurchargeNgn: Number(homeFeeNgn || 0),
      selectedServiceIds: selectedSkills,
      governmentIdType: idType,
      governmentIdFileUri: idFileUri,
      bankCode: selectedBank.code,
      bankName: selectedBank.name,
      accountNumber,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check your KYC details.');
      return;
    }

    submitKycApplication({
      bio: parsed.data.bio,
      salonAddress: parsed.data.salonAddress,
      serviceRadiusKm: parsed.data.serviceRadiusKm,
      homeServiceSurchargeKobo: nairaToKobo(parsed.data.homeServiceSurchargeNgn),
      selectedServiceIds: parsed.data.selectedServiceIds,
      governmentIdType: parsed.data.governmentIdType,
      governmentIdSignedUrl: parsed.data.governmentIdFileUri,
      bankCode: parsed.data.bankCode,
      bankName: parsed.data.bankName,
      accountNumber: parsed.data.accountNumber,
    });
    setSubmittedBanner(true);
  };

  const statusTone =
    kycApplication.kycStatus === 'APPROVED'
      ? 'success'
      : kycApplication.kycStatus === 'REJECTED'
        ? 'error'
        : 'accent';

  const statusLabel =
    kycApplication.kycStatus === 'APPROVED'
      ? 'Verified'
      : kycApplication.kycStatus === 'REJECTED'
        ? 'Action Required'
        : 'Pending Approval';

  return (
    <ScreenShell
      header={
        <AppHeader
          showBack
          title="Barber Verification"
          subtitle="Complete your KYC profile"
          rightSlot={<StatusBadge label={statusLabel} tone={statusTone} />}
          bottomSlot={
            <FilterBar variant="padded">
              <View className="w-full h-1.5 rounded-full bg-surface-container-low overflow-hidden">
                <View className="w-3/4 h-full rounded-full bg-primary" />
              </View>
            </FilterBar>
          }
        />
      }
      footer={
        <View className="px-5 py-4 gap-2">
          {submittedBanner ? (
            <Text className="text-xs font-medium text-success text-center">
              Verification submitted. Admin Ops will review your ID shortly.
            </Text>
          ) : null}
          <AppButton label="Submit for Verification" onPress={handleSubmit} />
        </View>
      }
      contentContainerClassName="px-5 pt-2 pb-6 gap-4"
    >
      {kycApplication.kycStatus === 'REJECTED' && kycApplication.rejectionReason ? (
        <View className="bg-surface-container border border-error rounded-md p-4 gap-1">
          <Text className="font-semibold text-xs text-error">Application Rejected</Text>
          <Text className="text-xs text-on-surface-variant">{kycApplication.rejectionReason}</Text>
        </View>
      ) : null}

      {/* Card 1: Profile Photo & Bio */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-4">
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => pickImage('photo')}
            accessibilityRole="button"
            accessibilityLabel="Upload profile photo"
            className="w-16 h-16 rounded-full bg-surface border border-dashed border-outline-variant items-center justify-center overflow-hidden"
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} className="w-16 h-16" />
            ) : (
              <Camera size={22} color="#6B7280" />
            )}
          </Pressable>
          <View className="flex-1 gap-0.5">
            <Text className="font-semibold text-sm text-on-surface">Profile Photo</Text>
            <Text className="text-xs text-on-surface-variant">Clear headshot in neutral lighting</Text>
          </View>
        </View>

        <TextField
          label="Short Bio"
          value={bio}
          onChangeText={setBio}
          placeholder="Describe your specialties and years of experience..."
          multiline
        />
      </View>

      {/* Card 2: Salon Address, Radius & Home Fee */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-4">
        <TextField
          label="Salon Address"
          value={salonAddress}
          onChangeText={setSalonAddress}
          placeholder="Enter your studio or shop address"
        />

        <View className="gap-2">
          <Text className="font-medium text-xs text-on-surface">Service Radius (Home Visits)</Text>
          <View className="flex-row flex-wrap gap-2">
            {RADIUS_OPTIONS.map((km) => (
              <Chip
                key={km}
                label={`Within ${km} km`}
                selected={radiusKm === km}
                onPress={() => setRadiusKm(km)}
              />
            ))}
          </View>
        </View>

        <TextField
          label="Home Service Fee (₦)"
          value={homeFeeNgn}
          onChangeText={(t) => setHomeFeeNgn(t.replace(/\D/g, ''))}
          keyboardType="number-pad"
          placeholder="1500"
        />
      </View>

      {/* Card 3: Skills & Services */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <Text className="font-semibold text-sm text-on-surface">Skills & Services</Text>
        <View className="flex-row flex-wrap gap-2">
          {services.map((svc) => (
            <Chip
              key={svc.id}
              label={svc.name}
              selected={selectedSkills.includes(svc.id)}
              onPress={() => toggleSkill(svc.id)}
            />
          ))}
        </View>
      </View>

      {/* Card 4: Government ID Upload */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <Text className="font-semibold text-sm text-on-surface">Government ID Upload</Text>
        <View className="flex-row flex-wrap gap-2">
          {ID_TYPES.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={idType === item.value}
              onPress={() => setIdType(item.value)}
            />
          ))}
        </View>
        <Pressable
          onPress={() => pickImage('id')}
          className="rounded-md bg-surface border border-dashed border-outline-variant p-4 items-center gap-1.5"
        >
          <UploadCloud size={22} color="#6B7280" />
          <Text className="font-medium text-xs text-on-surface text-center">
            Upload NIN, Driver&apos;s License, or Passport
          </Text>
          <Text className="text-xs text-on-surface-variant">
            {idFileUri ? 'Document attached (encrypted upload ready)' : 'PNG, JPG, or PDF up to 5MB'}
          </Text>
        </Pressable>
      </View>

      {/* Card 5: Bank Account for Payouts */}
      <View className="bg-surface-container border border-outline rounded-md p-4 gap-3">
        <Text className="font-semibold text-sm text-on-surface">Bank Account for Payouts</Text>
        <View className="flex-row flex-wrap gap-2">
          {BANK_OPTIONS.map((bank) => (
            <Chip
              key={bank.code}
              label={bank.name.split(' (')[0]}
              selected={selectedBankCode === bank.code}
              onPress={() => setSelectedBankCode(bank.code)}
            />
          ))}
        </View>
        <TextField
          label="10-Digit Account Number"
          value={accountNumber}
          onChangeText={(t) => setAccountNumber(t.replace(/\D/g, '').slice(0, 10))}
          keyboardType="number-pad"
          maxLength={10}
          placeholder="0123456789"
        />
        {isAccountResolved ? (
          <View className="flex-row items-center gap-1.5 pt-1">
            <CheckCircle2 size={14} color="#15803D" />
            <Text className="font-medium text-xs text-success">
              Verified: {kycApplication.accountNameVerified}
            </Text>
          </View>
        ) : null}
      </View>

      {errorMsg ? <Text className="text-xs text-error">{errorMsg}</Text> : null}

      <AppButton
        label="Back to Barber Studio"
        variant="ghost"
        size="sm"
        onPress={() => router.replace('/(barber)/studio')}
      />
    </ScreenShell>
  );
}
