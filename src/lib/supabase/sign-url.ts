import type { createServiceClient } from '@/lib/supabase/service';

const SIGNED_URL_EXPIRY = 3600; // 1 hour
const RESULTS_PATH_PREFIX = '/storage/v1/object/results/';

/** Generate a signed URL for a storage path, or pass through external URLs. */
export async function signStorageUrl(
  urlOrPath: string,
  service: ReturnType<typeof createServiceClient>,
): Promise<string | null> {
  if (!urlOrPath) return null;

  // Extract storage path from our full Supabase URL
  let storagePath: string | null = null;
  const prefixIdx = urlOrPath.indexOf(RESULTS_PATH_PREFIX);
  if (prefixIdx !== -1) {
    storagePath = urlOrPath.slice(prefixIdx + RESULTS_PATH_PREFIX.length);
  } else if (!urlOrPath.startsWith('http://') && !urlOrPath.startsWith('https://')) {
    // Bare relative path (legacy)
    storagePath = urlOrPath;
  }

  // External URL (vendor, persistence failed) — pass through
  if (!storagePath) {
    return urlOrPath;
  }

  const { data, error } = await service.storage
    .from('results')
    .createSignedUrl(storagePath, SIGNED_URL_EXPIRY);

  if (error || !data?.signedUrl) {
    console.error(`[sign-url] error for ${storagePath}:`, error);
    return null;
  }

  return data.signedUrl;
}
