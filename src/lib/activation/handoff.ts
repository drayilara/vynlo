import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import type { BillingState } from '@/lib/billing/types';

/**
 * Activation → studio handoff that survives the Polar checkout redirect.
 * The activation flow writes a record with the inputs (frame URL, product name);
 * the studio consumes it on arrival, generates the video script, and prefills
 * the video-create form. One-time: cleared on consumption.
 */

const STORAGE_KEY = 'vynlo-activation-handoff';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type HandoffOrigin = 'payment' | 'skip' | 'direct';

export interface HandoffRecord {
  v: 1;
  imageUrl: string;
  productName?: string;
  origin: HandoffOrigin;
  createdAt: number;
}

export function writeHandoff(record: Omit<HandoffRecord, 'v' | 'createdAt'>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, createdAt: Date.now(), ...record }));
  } catch { /* storage unavailable — handoff silently degrades */ }
}

export function readHandoff(): HandoffRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as HandoffRecord;
    if (record.v !== 1 || !record.imageUrl || Date.now() - record.createdAt > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return record;
  } catch {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    return null;
  }
}

export function clearHandoff(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
}

// In-flight memoization — checkout-success pre-warms the call during payment
// polling; the studio awaits the same promise after the (soft) navigation.
let scriptPromise: Promise<unknown> | null = null;
let scriptPromiseKey: string | null = null;

export function ensureVideoScript(record: HandoffRecord): Promise<unknown> {
  const key = `${record.imageUrl}|${record.productName ?? ''}`;
  if (scriptPromise && scriptPromiseKey === key) return scriptPromise;

  scriptPromiseKey = key;
  const promise = (async () => {
    const res = await fetch('/api/activation/video-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedImageUrl: record.imageUrl,
        productName: record.productName || undefined,
        videoModel: 'Seedance 2.0',
      }),
    });
    if (!res.ok) throw new Error('Video script generation failed');
    return res.json();
  })();

  // Reset the memo on failure so a retry fires a fresh request
  promise.catch(() => {
    if (scriptPromiseKey === key) {
      scriptPromise = null;
      scriptPromiseKey = null;
    }
  });

  scriptPromise = promise;
  return promise;
}

/** Prefill the video-create form with the generated script and starting frame. */
export function completeHandoff(script: unknown, record: HandoffRecord): void {
  const { patchForm, setTool } = useStudioFormStore.getState();
  patchForm('videoCreate', {
    prompt: JSON.stringify(script, null, 2),
    images: [{ url: record.imageUrl, name: 'activation-frame.png', slot: 0 }],
    imageMode: 'frames',
    model: 'seedance2',
    aspectRatio: '9:16',
    duration: 15,
    // draft + a persisted 'cinema' quality would trip the mismatch modal on Generate
    quality: 'standard',
    generateAudio: true,
    draftMode: true,
  });
  setTool('video', 'create');
}

/**
 * Payment-origin records only fire once billing confirms the purchase
 * (mirrors checkout-success's predicate); skip/direct are always eligible.
 * An abandoned checkout stays dormant until the record expires.
 */
export function isHandoffEligible(record: HandoffRecord, billingState: BillingState | null): boolean {
  if (record.origin !== 'payment') return true;
  if (!billingState) return false;
  return (
    billingState.type === 'active' ||
    (billingState.type === 'trial_active' && billingState.trial.kind === 'paid')
  );
}
