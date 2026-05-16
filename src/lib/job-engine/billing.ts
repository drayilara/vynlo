import { createServiceClient } from '@/lib/supabase/service';
import { captureCredits, releaseCredits } from '@/lib/credits-engine';
import { getCreditRate } from '@/app/(app)/studio/_lib/credit-config';

/**
 * Handles credit capture after a successful job.
 * Routes based on billing_mode:
 *   wallet → per-second recalc + capture RPC
 *   trial  → no-op (already charged at creation)
 */
export async function captureJobCredits(jobId: string): Promise<void> {
  const supabase = createServiceClient();

  const { data: job, error } = await supabase
    .from('jobs')
    .select('id, credit_cost, model_id, tool, actual_duration_s, billing_status, billing_mode, workspace_id, is_first_video')
    .eq('id', jobId)
    .single();

  if (error || !job) {
    console.error(`[billing] failed to fetch job ${jobId} for capture:`, error?.message);
    return;
  }

  // Trial jobs are already captured at creation — flip first-video flag on success
  if (job.billing_mode === 'trial') {
    if (job.is_first_video) {
      await supabase
        .from('trial_credits')
        .update({ first_video_generated: true })
        .eq('workspace_id', job.workspace_id)
        .eq('first_video_generated', false);
      console.log(`[billing] first video flag set for workspace=${job.workspace_id} job=${jobId}`);
    }
    return;
  }

  if (job.billing_status !== 'reserved') {
    return;
  }

  const reservedCost = job.credit_cost ?? 0;
  if (reservedCost === 0) return;

  let finalCost = reservedCost;

  const { mode, rate, surcharge } = getCreditRate(job.model_id, job.tool);
  if (mode === 'per_second' && job.actual_duration_s != null) {
    finalCost = Math.ceil(job.actual_duration_s) * rate + surcharge;
    console.log(
      `[billing] per-second recalc: job=${jobId} duration=${job.actual_duration_s}s rate=${rate}/s surcharge=${surcharge} final=${finalCost} (reserved=${reservedCost})`,
    );
  }

  try {
    await captureCredits(jobId, finalCost);
    console.log(`[billing] captured ${finalCost} credits for job=${jobId}`);
  } catch (err) {
    console.error(`[billing] capture failed for job=${jobId}:`, err);
  }
}

/**
 * Releases/refunds credits for a failed or canceled job.
 * Routes based on billing_mode:
 *   wallet → release reserved credits back to available
 *   trial  → refund credits back to trial_credits
 */
export async function releaseJobCredits(jobId: string): Promise<void> {
  const supabase = createServiceClient();

  const { data: job } = await supabase
    .from('jobs')
    .select('id, billing_mode, billing_status, credit_cost, workspace_id')
    .eq('id', jobId)
    .single();

  if (!job) return;

  if (job.billing_mode === 'trial') {
    if (job.billing_status !== 'captured') return;

    const refundAmount = job.credit_cost ?? 0;
    if (refundAmount === 0) return;

    try {
      await supabase.rpc('refund_trial_credits', {
        p_workspace_id: job.workspace_id,
        p_amount: refundAmount,
      });
      await supabase.from('jobs')
        .update({ billing_status: 'released' })
        .eq('id', jobId);
      console.log(`[billing] refunded ${refundAmount} trial credits for job=${jobId}`);
    } catch (err) {
      console.error(`[billing] trial refund failed for job=${jobId}:`, err);
    }
    return;
  }

  // Wallet mode — existing release flow
  try {
    await releaseCredits(jobId);
    console.log(`[billing] released credits for job=${jobId}`);
  } catch (err) {
    console.error(`[billing] release failed for job=${jobId}:`, err);
  }
}
