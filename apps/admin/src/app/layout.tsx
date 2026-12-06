import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AdminStoreProvider } from '@/components/AdminStoreProvider';

const plusJakarta = localFont({
  src: [
    { path: './fonts/PlusJakartaSans_400Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/PlusJakartaSans_500Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/PlusJakartaSans_600SemiBold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/PlusJakartaSans_700Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'iCutz — Admin Operations',
  description: 'Restricted operations portal for iCutz barber marketplace.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="antialiased">
        <AdminStoreProvider>{children}</AdminStoreProvider>
      </body>
    </html>
  );
}
