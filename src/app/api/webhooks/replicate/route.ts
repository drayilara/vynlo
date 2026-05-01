import { after, NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { persistResults } from '@/lib/job-engine/persist-result';
import { captureJobCredits, releaseJobCredits } from '@/lib/job-engine/billing';
import { verifyReplicateWebhook } from '@/lib/webhook-verify';

/**
 * POST /api/webhooks/replicate
 * Receives Replicate prediction webhooks (filtered to "completed" events only).
 *
 * Replicate sends the full prediction object:
 * { id, status, output, error, metrics, ... }
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  if (!verifyReplicateWebhook(req.headers, rawBody)) {
    console.warn('[webhook/replicate] signature verification failed');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = JSON.parse(rawBody);

  after(async () => {
    try {
      await processReplicateWebhook(body);
    } catch (err) {
      console.error('[webhook/replicate] processing error', err);
    }
  });

  return NextResponse.json({ received: true });
}

async function processReplicateWebhook(body: Record<string, unknown>) {
  const predictionId = body.id as string | undefined;
  if (!predictionId) {
    console.warn('[webhook/replicate] no id in payload');
    return;
  }

  const status = body.status as string | undefined;
  const supabase = createServiceClient();

  if (status === 'succeeded') {
    const resultUrls = parseOutput(body.output);

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'succeeded',
        result_urls: resultUrls,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq('vendor_job_id', predictionId)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/replicate] update error', error);
      return;
    }
    if (count === 0) {
      console.warn(`[webhook/replicate] 0 rows matched for predictionId=${predictionId} — vendor_job_id may not match or job already completed`);
      return;
    }
    console.log(`[webhook/replicate] updated ${count} row(s) for predictionId=${predictionId}`);

    // Persist results and generate covers
    const { data: job } = await supabase
      .from('jobs')
      .select('id, workspace_id, result_urls, result_type')
      .eq('vendor_job_id', predictionId)
      .single();

    if (job && job.result_urls?.length) {
      try {
        await persistResults(job);
        await captureJobCredits(job.id);
      } catch (err) {
        console.error(`[webhook/replicate] persist/capture error for job=${job.id}:`, err);
        await releaseJobCredits(job.id);
      }
    }
  } else if (status === 'failed' || status === 'canceled') {
    const errorMsg = (body.error as string) || 'Generation failed';

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'failed',
        error_message: errorMsg,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq('vendor_job_id', predictionId)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/replicate] update error', error);
    } else if (count === 0) {
      console.warn(`[webhook/replicate] 0 rows matched for failed predictionId=${predictionId}`);
    }

    // Release reserved credits for the failed job
    const { data: failedJob } = await supabase
      .from('jobs')
      .select('id')
      .eq('vendor_job_id', predictionId)
      .single();
    if (failedJob) await releaseJobCredits(failedJob.id);
  }
}

/** Replicate output can be a single URL string or an array of URLs. */
function parseOutput(output: unknown): string[] {
  if (!output) return [];
  if (typeof output === 'string') return [output];
  if (Array.isArray(output)) return output.filter((u) => typeof u === 'string');
  return [];
}
