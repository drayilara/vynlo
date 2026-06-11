'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { importImageFromUrl } from './upload-media';

/**
 * Shared handler for paste-a-link image imports in studio upload slots.
 * Owns the resolving state and error toasts so form parents stay thin.
 */
export function useUrlImport(opts: {
  maxSizeBytes?: number;
  onResult: (r: { url: string; filename: string; sizeBytes: number }) => void;
}) {
  const { maxSizeBytes, onResult } = opts;
  const [resolving, setResolving] = useState(false);

  const importUrl = useCallback((url: string) => {
    setResolving(true);
    importImageFromUrl(url, { maxBytes: maxSizeBytes })
      .then(onResult)
      .catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : 'Failed to fetch that link');
      })
      .finally(() => setResolving(false));
  }, [maxSizeBytes, onResult]);

  return { importUrl, resolving };
}
