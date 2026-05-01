import type { Metadata } from 'next';
import '../design-system/colors_and_type.css';
import './studio/shell.css';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AuthGate } from '@/lib/auth/AuthGate';
import { StudioProvider } from './studio/_lib/studio-context';
import { StudioShell } from './studio/_components/layout/StudioShell';
import { StudioFormHydrator } from '@/lib/stores/StudioFormHydrator';
import { CrispIdentify } from '@/lib/crisp/CrispIdentify';

export const metadata: Metadata = {
  title: 'Vynlo Studio',
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CrispIdentify />
      <StudioProvider>
        <StudioFormHydrator />
        <AuthGate />
        <StudioShell>{children}</StudioShell>
      </StudioProvider>
    </AuthProvider>
  );
}
