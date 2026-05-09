/**
 * All storage buckets (uploads, results, actors) are public.
 * URLs are stored as permanent public URLs — no signing or transformation needed.
 */
export function resolveResultUrl(url: string): string | null {
  return url || null;
}
