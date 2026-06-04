'use client';

import { useState, useCallback } from 'react';
import { uploadFile } from './upload-media';
import { toast } from '@/lib/toast';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg'];
const MAX_SIZE = 50 * 1024 * 1024; // 50MB
export const ACCEPT_STR = '.png,.jpg,.jpeg';

/**
 * Shared image-upload handler for the upload surfaces (Uploads view/page, AssetBrowser).
 * Validates type + size, uploads each file via `uploadFile`, then runs `onComplete` (e.g. SWR mutate).
 * Pass a referentially stable `onComplete` (SWR's `mutate` is stable).
 */
export function useImageUpload(onComplete?: () => void | Promise<unknown>) {
  const [uploading, setUploading] = useState(false);

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const all = Array.from(files);
    const tooLarge = all.filter(f => ACCEPTED_TYPES.includes(f.type) && f.size > MAX_SIZE);
    if (tooLarge.length) {
      toast.error(`${tooLarge.length === 1 ? `"${tooLarge[0].name}"` : `${tooLarge.length} files`} too large (max 50MB).`);
    }
    const valid = all.filter(f => ACCEPTED_TYPES.includes(f.type) && f.size <= MAX_SIZE);
    if (valid.length === 0) return;

    setUploading(true);
    try {
      await Promise.all(valid.map(file => uploadFile(file, file.name, 'image')));
      await onComplete?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [onComplete]);

  return { uploadFiles, uploading, ACCEPT_STR };
}
