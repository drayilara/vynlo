import { toast } from '@/lib/toast';

/** Display source — cover first, original fallback */
export function getDisplaySrc(asset: { coverSrc?: string; src: string }): string {
  return asset.coverSrc || asset.src;
}

/**
 * Download the original asset file via server proxy to avoid CORS.
 * Never throws — a failed download surfaces a toast, not a crash. All call sites
 * fire-and-forget, so an uncaught rejection here would surface as a runtime overlay.
 */
export async function downloadAsset(asset: { src: string; kind: string; id: string }): Promise<void> {
  try {
    // Pass the job id so the proxy can resolve a stale vendor temp URL against the
    // job's live result_urls (a Supabase src is streamed directly and ignores jobId).
    const params = new URLSearchParams({ url: asset.src });
    if (asset.id) params.set('jobId', asset.id);
    const res = await fetch(`/api/download?${params.toString()}`);
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);

    const blob = await res.blob();
    const ext = asset.kind === 'video' ? 'mp4' : 'png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vynlo-${asset.kind}-${asset.id.slice(0, 8)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error('[download] failed:', err);
    toast.error('Download failed. Please try again.');
  }
}
