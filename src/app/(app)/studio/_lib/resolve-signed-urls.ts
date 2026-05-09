import type { JobRow } from '@/lib/job-engine/types';

/**
 * All storage buckets are public — URLs are permanent.
 * This is a passthrough; no signing or caching needed.
 */
export async function resolveSignedUrls(jobs: JobRow[]): Promise<JobRow[]> {
  return jobs;
}
