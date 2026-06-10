'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import capitalize from 'lodash-es/capitalize';
import { useAuth } from '@/lib/auth/AuthProvider';
import { trackMeta, identifyUser } from '@/lib/meta-pixel';
import { getWorkspacePrefix } from '@/lib/workspace/utils';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import { useHasAssets } from '@/app/(app)/studio/_lib/use-has-assets';
import { HomeView } from '@/app/(app)/studio/_components/home/HomeView';
import { ActivationModal } from '@/app/(app)/studio/_components/modal/ActivationModal';

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { setMedia } = useStudio();
  const { hasAssets, loading } = useHasAssets();
  const [activationOpen, setActivationOpen] = useState(false);

  const prefix = getWorkspacePrefix(pathname);

  // ── Meta Pixel: CompleteRegistration for fresh signups (?welcome=1 from auth callback) ──
  // Dedup id is keyed on the workspace so it merges with the server CAPI event.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('welcome') !== '1') return;
    const workspaceId = pathname.match(/^\/workspace\/([^/]+)/)?.[1];
    if (!workspaceId) return;
    if (user?.email) identifyUser(user.email, user.id);
    trackMeta('CompleteRegistration', { content_name: 'signup' }, `completeregistration:${workspaceId}`);
    router.replace(pathname, { scroll: false });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const rawName =
    user?.user_metadata?.preferred_name
    || user?.user_metadata?.name?.split(' ')[0]
    || user?.email
    || '';

  const displayName = capitalize(rawName);

  const handleCreateFirstAd = useCallback(() => {
    setActivationOpen(true);
  }, []);

  const navigateToStudio = useCallback((media: 'image' | 'video') => {
    const { toolPerMedia, setTool } = useStudioFormStore.getState();
    setMedia(media);
    if (!toolPerMedia[media]) {
      setTool(media, 'create');
    }
    router.push(`${prefix}/studio`);
  }, [setMedia, router, prefix]);

  const handleCreateImageAd = useCallback(() => navigateToStudio('image'), [navigateToStudio]);
  const handleCreateVideoAd = useCallback(() => navigateToStudio('video'), [navigateToStudio]);

  const handleActivationComplete = useCallback(() => {
    router.push(`${prefix}/studio`);
  }, [router, prefix]);

  return (
    <>
      <HomeView
        displayName={displayName}
        hasAssets={hasAssets}
        loading={loading}
        onCreateFirstAd={handleCreateFirstAd}
        onCreateImageAd={handleCreateImageAd}
        onCreateVideoAd={handleCreateVideoAd}
      />
      <ActivationModal
        open={activationOpen}
        onOpenChange={setActivationOpen}
        onComplete={handleActivationComplete}
      />
    </>
  );
}
