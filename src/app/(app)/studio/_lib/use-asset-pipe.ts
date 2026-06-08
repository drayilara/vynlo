'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useStudio } from './studio-context';
import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import { USE_IN_TOOL_ROUTES } from './asset-pipe-config';
import { getModelConfig, resolveImageModel } from './model-config';
import { addVideoImage } from './video-utils';
import { toast } from '@/lib/toast';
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

    const forms = useStudioFormStore.getState().forms;

    if (route.field === 'sources') {
      // Edit Image (remix): append to the sources array, capped at the model's max.
      const f = forms.remix;
      const maxImages = getModelConfig(resolveImageModel(f.model), 'image.edit')?.inputs?.[0]?.max ?? 8;
      const sources = f.sources ?? [];
      if (sources.length >= maxImages) {
        toast.error(`You can add up to ${maxImages} reference images for this model.`);
      } else {
        storePatchForm('remix', { sources: [...sources, asset.src] });
      }
    } else if (route.field === 'images') {
      // Create video: append respecting frames/refs mode + the per-model cap.
      const result = addVideoImage(forms.videoCreate, {
        url: asset.src, name: asset.name || asset.id, coverUrl: asset.coverSrc, slot: 0,
      });
      if ('error' in result) toast.error(result.error);
      else storePatchForm('videoCreate', result);
    } else {
      // Lipsync actor (single value) — replace.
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
