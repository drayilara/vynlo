'use client';

import { useEffect } from 'react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useStudioFormStore, enableDbSync, disableDbSync } from './studio-form-store';

/**
 * Hydrates studio form state from Supabase on auth.
 * DB state takes priority over localStorage for cross-device accuracy.
 * Mount once inside the authenticated layout.
 */
export function StudioFormHydrator() {
  const { user } = useAuth();
  const loadFromDb = useStudioFormStore(s => s.loadFromDb);

  useEffect(() => {
    if (user?.id) {
      enableDbSync(user.id);
      loadFromDb(user.id);
    } else {
      disableDbSync();
    }
    return () => disableDbSync();
  }, [user?.id, loadFromDb]);

  return null;
}
