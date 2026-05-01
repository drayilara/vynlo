import type { JobStatus } from './types';

const KIE_STATUS_MAP: Record<string, JobStatus> = {
  PENDING: 'running',
  RUNNING: 'running',
  SUCCESS: 'succeeded',
  FAILURE: 'failed',
};

const REPLICATE_STATUS_MAP: Record<string, JobStatus> = {
  starting: 'running',
  processing: 'running',
  succeeded: 'succeeded',
  failed: 'failed',
  canceled: 'failed',
};

const VENDOR_MAPS: Record<string, Record<string, JobStatus>> = {
  kie: KIE_STATUS_MAP,
  replicate: REPLICATE_STATUS_MAP,
};

/**
 * Maps a vendor-specific status string to our internal JobStatus.
 * Returns 'failed' for any unrecognized vendor or status.
 */
export function normalizeStatus(vendor: string, vendorStatus: string): JobStatus {
  const map = VENDOR_MAPS[vendor];
  if (!map) return 'failed';
  return map[vendorStatus] ?? 'failed';
}
