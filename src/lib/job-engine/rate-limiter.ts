import { SupabaseClient } from '@supabase/supabase-js';
import type { Vendor } from './types';

const VENDOR_LIMITS: Record<Vendor, { maxRequests: number; windowMs: number }> = {
  kie: { maxRequests: 16, windowMs: 10_000 },
  replicate: { maxRequests: 500, windowMs: 60_000 },
  heygen: { maxRequests: 10, windowMs: 60_000 },
};

interface CapacityResult {
  allowed: boolean;
  current: number;
  limit: number;
}

/**
 * Checks whether we can dispatch another job for the given vendor
 * by counting recent dispatches within the vendor's rate window.
 */
export async function checkVendorCapacity(
  supabase: SupabaseClient,
  vendor: Vendor,
): Promise<CapacityResult> {
  const config = VENDOR_LIMITS[vendor];
  if (!config) {
    return { allowed: false, current: 0, limit: 0 };
  }

  const windowStart = new Date(Date.now() - config.windowMs).toISOString();

  const { count, error } = await supabase
    .from('jobs')
    .select('*', { count: 'exact', head: true })
    .eq('vendor', vendor)
    .gte('dispatched_at', windowStart)
    .not('dispatched_at', 'is', null);

  if (error) {
    console.error('[rate-limiter] count error', error);
    return { allowed: false, current: 0, limit: config.maxRequests };
  }

  const current = count ?? 0;
  return {
    allowed: current < config.maxRequests,
    current,
    limit: config.maxRequests,
  };
}
