'use client';

import dynamic from 'next/dynamic';
import { useAuth } from './AuthProvider';

const AuthModal = dynamic(
  () => import('@/app/(app)/studio/_components/modal/AuthModal').then(m => ({ default: m.AuthModal })),
  { ssr: false }
);

export function AuthGate() {
  const { authModalOpen, closeAuthModal } = useAuth();

  return authModalOpen ? <AuthModal onClose={closeAuthModal} /> : null;
}
