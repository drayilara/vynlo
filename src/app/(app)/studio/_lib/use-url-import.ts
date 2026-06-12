'use client';

import { useState, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { resolveUrl, type PageImageCandidate } from './upload-media';

/**
 * Shared handler for paste-a-link image imports in studio upload slots.
 * Owns the resolving state, the candidate-picker state for product pages,
 * and error toasts so form parents stay thin. Spread `picker` into a
 * `<UrlCandidatePicker />` next to the form's other modals.
 */
export function useUrlImport(opts: {
  maxSizeBytes?: number;
  onResult: (r: { url: string; filename: string; sizeBytes: number }) => void;
}) {
  const { maxSizeBytes, onResult } = opts;
  const [resolving, setResolving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pickerData, setPickerData] = useState<{ title: string | null; candidates: PageImageCandidate[] } | null>(null);
  // Ignore late resolutions after the user cancelled or restarted the flow
  const seqRef = useRef(0);
  // Call the latest onResult at resolve time — the closure captured when the
  // fetch started may hold stale form state (e.g. an images array missing a
  // slot the user filled while the resolve was in flight).
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const importUrl = useCallback(async (url: string) => {
    const seq = ++seqRef.current;
    setResolving(true);
    try {
      const result = await resolveUrl(url, { maxBytes: maxSizeBytes });
      if (seq !== seqRef.current) return;

      if (result.kind === 'image') {
        setPickerData(null);
        onResultRef.current(result);
        return;
      }

      if (result.images.length >= 2) {
        setPickerData({ title: result.title ?? null, candidates: result.images });
        return;
      }

      const first = result.images[0];
      if (!first) throw new Error('No image found at that link');
      const second = await resolveUrl(first.url, { maxBytes: maxSizeBytes });
      if (seq !== seqRef.current) return;
      if (second.kind !== 'image') throw new Error('No image found at that link');
      setPickerData(null);
      onResultRef.current(second);
    } catch (err) {
      if (seq !== seqRef.current) return;
      toast.error(err instanceof Error ? err.message : 'Failed to fetch that link');
    } finally {
      if (seq === seqRef.current) setResolving(false);
    }
  }, [maxSizeBytes]);

  const confirmCandidate = useCallback(async (candidateUrl: string) => {
    const seq = ++seqRef.current;
    setImporting(true);
    try {
      const result = await resolveUrl(candidateUrl, { maxBytes: maxSizeBytes });
      if (seq !== seqRef.current) return;
      if (result.kind !== 'image') throw new Error('No image found at that link');
      onResultRef.current(result);
      setPickerData(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      // Picker stays open so the user can pick a different image
      toast.error(err instanceof Error ? err.message : 'Failed to fetch that image');
    } finally {
      if (seq === seqRef.current) setImporting(false);
    }
  }, [maxSizeBytes]);

  const handlePickerOpenChange = useCallback((open: boolean) => {
    if (open) return;
    seqRef.current += 1;
    setPickerData(null);
    setImporting(false);
    setResolving(false);
  }, []);

  return {
    importUrl,
    resolving,
    picker: {
      open: pickerData !== null,
      title: pickerData?.title ?? null,
      candidates: pickerData?.candidates ?? [],
      importing,
      onConfirm: confirmCandidate,
      onOpenChange: handlePickerOpenChange,
    },
  };
}
