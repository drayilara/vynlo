import type { JobRow } from '@/lib/job-engine/types';

// ── Signed URL cache ──
// Signed URLs expire after 1 hour; we cache for 45 min to stay safe.
// This prevents re-signing on every SWR revalidation, which would change
// src attributes and force browsers to re-download heavy assets.

const CACHE_TTL = 45 * 60 * 1000; // 45 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000; // prune stale entries every 5 min

interface CachedUrls {
  result_urls: string[];
  cover_urls: string[];
  signedAt: number;
}

const urlCache = new Map<string, CachedUrls>();
let lastCleanup = Date.now();

function pruneStaleEntries() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [id, entry] of urlCache) {
    if (now - entry.signedAt >= CACHE_TTL) urlCache.delete(id);
  }
}

/**
 * Resolve signed URLs for succeeded jobs that have private storage paths.
 * Calls /api/results/{jobId} to get time-limited signed URLs (1hr expiry).
 * Jobs without storage paths or non-succeeded jobs pass through unchanged.
 * Results are cached per job ID for 45 min to avoid URL churn on revalidation.
 */
export async function resolveSignedUrls(jobs: JobRow[]): Promise<JobRow[]> {
  pruneStaleEntries();

  const resolved = await Promise.all(
    jobs.map(async (job) => {
      if (job.status !== 'succeeded' || !job.result_urls?.length) return job;

      const needsSigning = job.result_urls.some(
        (u: string) =>
          u.includes('/storage/v1/object/results/') ||
          (!u.startsWith('http://') && !u.startsWith('https://')),
      );
      if (!needsSigning) return job;

      // Return cached signed URLs if still fresh
      const cached = urlCache.get(job.id);
      if (cached && Date.now() - cached.signedAt < CACHE_TTL) {
        return { ...job, result_urls: cached.result_urls, cover_urls: cached.cover_urls };
      }

      try {
        const r = await fetch(`/api/results/${job.id}`);
        if (r.ok) {
          const d = await r.json();
          const result_urls: string[] = d.urls;
          const cover_urls: string[] = d.cover_urls ?? [];
          urlCache.set(job.id, { result_urls, cover_urls, signedAt: Date.now() });
          return { ...job, result_urls, cover_urls };
        }
        // 404 = job deleted or missing — mark URLs empty so it's filtered from the grid
        if (r.status === 404) {
          urlCache.delete(job.id);
          return { ...job, result_urls: [], cover_urls: [] };
        }
      } catch { /* network error — fall through with unsigned URLs */ }
      return job;
    }),
  );
  return resolved;
}
