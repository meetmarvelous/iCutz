import React from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/store/app-store';

export default function IndexGate() {
  const { session } = useAppStore();

  if (!session) {
    return <Redirect href="/auth/login" />;
  }

  if (session.role === 'BARBER_VERIFIED') {
    return <Redirect href="/(barber)/studio" />;
  }

  if (session.role === 'BARBER_PENDING') {
    return <Redirect href="/(barber)/kyc" />;
  }

  return <Redirect href="/(client)/explore" />;
}
