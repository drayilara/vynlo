'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useStudio } from './studio-context';
import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import { USE_IN_TOOL_ROUTES } from './asset-pipe-config';
import type { Asset } from './types';

/**
 * Shared hook for piping an asset into a studio tool.
 * Usable from any page under the (app) route group.
 * When called outside /studio, navigates there after setting state.
 */
export function useAssetPipe() {
  const { setMedia, isMobile, setMobilePanel } = useStudio();
  const storeSetTool = useStudioFormStore(s => s.setTool);
  const storePatchForm = useStudioFormStore(s => s.patchForm);
  const router = useRouter();

  return useCallback((asset: Asset, toolId: string) => {
    const route = USE_IN_TOOL_ROUTES[toolId];
    if (!route || !asset) return;

    setMedia(route.media);
    storeSetTool(route.media, route.editTool || null);

    if (route.field === 'images') {
      storePatchForm(route.formKey, { images: [{ url: asset.src, name: asset.name || asset.id, slot: 0 }] });
    } else if (route.field === 'sources') {
      storePatchForm(route.formKey, { sources: [asset.src] });
    } else {
      storePatchForm(route.formKey, { [route.field]: asset.src, sourceName: asset.name });
    }

    // On mobile, switch to the Create tab so the user sees the populated form
    if (isMobile) {
      setMobilePanel('create');
    }

    // Navigate to studio if not already there
    if (!window.location.pathname.includes('/studio')) {
      router.push('/studio');
    }
  }, [setMedia, isMobile, setMobilePanel, storeSetTool, storePatchForm, router]);
}
