import type { Vendor, JobInput } from './types';
import { createServiceClient } from '@/lib/supabase/service';
import { checkVendorCapacity } from './rate-limiter';
import { dispatchToVendor } from './dispatch';
import { reserveCredits, InsufficientCreditsError } from '@/lib/credits-engine';
import { releaseJobCredits } from '@/lib/job-engine/billing';
import { canGenerate, getBillingMode, type BillingMode } from '@/lib/billing/gate';
import { ModelLockedError } from '@/lib/billing/entitlements';
import { inngest } from '@/lib/inngest';

interface CreateJobResult {
  id: string;
  status: string;
}

/**
 * Orchestrates job creation: save → reserve credits → dispatch via Inngest.
 * Uses the service-role client (bypasses RLS) because we need UPDATE access.
 * Auth is validated in the API route before calling this.
 */
export async function createJob(
  userId: string,
  input: JobInput,
): Promise<CreateJobResult> {
  const supabase = createServiceClient();
  const creditCost = input.credit_cost ?? 0;

  // 1. Determine billing mode first (needed for first-video check before gate)
  let billingMode: BillingMode = 'wallet';
  let isFirstVideo = false;

  if (creditCost > 0) {
    billingMode = await getBillingMode(input.workspace_id);

    // First-video detection: PAID trial users get their first video at cost.
    // Free-kind trials never qualify (video models are locked for them anyway).
    const isVideoTool = input.tool === 'video.create' || input.tool === 'video.lipsync';
    if (billingMode === 'trial' && isVideoTool) {
      const { data: trial } = await supabase
        .from('trial_credits')
        .select('first_video_generated, kind')
        .eq('workspace_id', input.workspace_id)
        .single();
      if (trial && trial.kind === 'paid' && !trial.first_video_generated) {
        isFirstVideo = true;
      }
    }
  }

  // 2. Billing gate — access + model entitlement + sufficient credits.
  // Runs regardless of credit cost so model restrictions can't be bypassed.
  const gate = await canGenerate(input.workspace_id, creditCost, input.model_id);
  if (!gate.allowed) {
    if (gate.reason === 'model_locked') {
      throw new ModelLockedError();
    }
    throw new InsufficientCreditsError(
      gate.reason === 'insufficient_credits'
        ? `Insufficient credits (need ${gate.shortfall} more)`
        : gate.reason === 'trial_locked'
          ? 'Trial ended'
          : 'No active subscription',
    );
  }

  // 3. Save to DB as queued
  const { data: job, error: insertError } = await supabase
    .from('jobs')
    .insert({
      workspace_id: input.workspace_id,
      user_id: userId,
      tool: input.tool,
      model_id: input.model_id,
      vendor: input.vendor,
      prompt: input.prompt ?? '',
      payload: input.payload ?? {},
      result_type: input.result_type ?? null,
      credit_cost: creditCost,
      billing_mode: billingMode,
      is_first_video: isFirstVideo,
      status: 'queued',
    })
    .select('id, status')
    .single();

  if (insertError || !job) {
    throw new Error(`Failed to create job: ${insertError?.message}`);
  }

  // 4. Charge credits based on billing mode
  if (creditCost > 0) {
    try {
      if (billingMode === 'trial') {
        await supabase.rpc('decrement_trial_credits', {
          p_workspace_id: input.workspace_id,
          p_amount: creditCost,
        });
        // Trial: cost is final at creation — mark captured immediately
        await supabase.from('jobs')
          .update({ billing_status: 'captured' })
          .eq('id', job.id);
      } else {
        await reserveCredits(input.workspace_id, job.id, creditCost);
      }
    } catch (err) {
      await supabase.from('jobs').delete().eq('id', job.id);
      throw err;
    }
  }

  // 5. Send to Inngest for dispatch. A send failure must NOT fail the request:
  // the job is committed and paid for, and job-cleanup-sweep dispatches stuck
  // queued jobs within ~5 minutes.
  try {
    await inngest.send({
      id: `dispatch-${job.id}`,
      name: 'jobs/dispatch.requested',
      data: {
        jobId: job.id,
        vendor: input.vendor,
        modelId: input.model_id,
        payload: input.payload ?? {},
      },
    });
  } catch (err) {
    console.warn(
      `[job-engine] inngest.send failed for job=${job.id} — cleanup sweep will dispatch it:`,
      err instanceof Error ? err.message : err,
    );
  }

  return { id: job.id, status: 'queued' };
}

/**
 * Attempts to dispatch a single job. Used by Inngest dispatch-job and cleanup sweep.
 * Claims the job atomically via dispatched_at to prevent double-dispatch.
 * Updates the job in-place: queued → running (success) or queued → failed (error).
 */
export async function tryDispatch(
  jobId: string,
  vendor: Vendor,
  modelId: string,
  payload: Record<string, unknown>,
): Promise<boolean> {
  const supabase = createServiceClient();

  // Rate check
  const capacity = await checkVendorCapacity(supabase, vendor);
  if (!capacity.allowed) {
    return false;
  }

  // Claim the job atomically to prevent double-dispatch
  const { data: claimed } = await supabase
    .from('jobs')
    .update({ dispatched_at: new Date().toISOString() })
    .eq('id', jobId)
    .eq('status', 'queued')
    .is('dispatched_at', null)
    .select('id')
    .maybeSingle();

  if (!claimed) return false;

  try {
    const { vendorJobId } = await dispatchToVendor(vendor, modelId, payload, jobId);

    await supabase
      .from('jobs')
      .update({
        status: 'running',
        vendor_job_id: vendorJobId,
        started_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[engine] dispatch failed for job ${jobId}:`, message);

    await supabase
      .from('jobs')
      .update({
        status: 'failed',
        error_message: message,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    // Release/refund credits for the failed job (handles both wallet and trial mode)
    await releaseJobCredits(jobId);

    return false;
  }
}
