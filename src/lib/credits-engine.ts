import { createServiceClient } from '@/lib/supabase/service';

export interface WalletBalance {
  balance: number;
  reserved: number;
  available: number;
}

export class InsufficientCreditsError extends Error {
  status = 402;
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientCreditsError';
  }
}

/**
 * Atomically reserves credits for a job before it runs.
 * Throws InsufficientCreditsError (402) if available balance is too low.
 */
export async function reserveCredits(
  workspaceId: string,
  jobId: string,
  amount: number,
): Promise<WalletBalance> {
  const supabase = createServiceClient();

  const { data, error } = await supabase.rpc('reserve_credits', {
    p_workspace_id: workspaceId,
    p_job_id: jobId,
    p_amount: amount,
  });

  if (error) {
    if (error.message.includes('INSUFFICIENT_CREDITS')) {
      throw new InsufficientCreditsError(error.message);
    }
    if (error.message.includes('WALLET_NOT_FOUND')) {
      throw new InsufficientCreditsError('No wallet found for this workspace');
    }
    throw new Error(`reserve_credits failed: ${error.message}`);
  }

  return data as WalletBalance;
}

/**
 * Captures (charges) credits after a job succeeds.
 * finalAmount may differ from the reserved estimate for per-second models.
 */
export async function captureCredits(
  jobId: string,
  finalAmount: number,
): Promise<void> {
  const supabase = createServiceClient();

  const { error } = await supabase.rpc('capture_credits', {
    p_job_id: jobId,
    p_final_amount: finalAmount,
  });

  if (error) {
    console.error(`[credits] capture failed for job=${jobId}:`, error.message);
    throw new Error(`capture_credits failed: ${error.message}`);
  }
}

/**
 * Releases reserved credits without charging. Used for failed/canceled jobs.
 * Idempotent — safe to call on jobs that aren't reserved.
 */
export async function releaseCredits(jobId: string): Promise<void> {
  const supabase = createServiceClient();

  const { error } = await supabase.rpc('release_credits', {
    p_job_id: jobId,
  });

  if (error) {
    console.error(`[credits] release failed for job=${jobId}:`, error.message);
    throw new Error(`release_credits failed: ${error.message}`);
  }
}

/** Returns the current wallet balance for a workspace. */
export async function getBalance(workspaceId: string): Promise<WalletBalance> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('wallets')
    .select('balance, reserved')
    .eq('workspace_id', workspaceId)
    .single();

  if (error || !data) {
    return { balance: 0, reserved: 0, available: 0 };
  }

  return {
    balance: data.balance,
    reserved: data.reserved,
    available: data.balance - data.reserved,
  };
}
