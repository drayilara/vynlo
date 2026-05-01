import { after, NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { persistResults } from '@/lib/job-engine/persist-result';
import { captureJobCredits, releaseJobCredits } from '@/lib/job-engine/billing';
import { verifyKieWebhook } from '@/lib/webhook-verify';

/**
 * POST /api/webhooks/kie
 * Receives Kie AI task callbacks on completion (success or failure).
 *
 * Two payload formats:
 *   Seedance/Kling: { code, msg, data: { taskId, state, resultJson, failMsg, failCode } }
 *   Veo:            { code, msg, data: { taskId, info: { resultUrls, result_urls } } }
 */
export async function POST(req: NextRequest) {
  const body = await req.json();

  if (!verifyKieWebhook(req.headers, body)) {
    console.warn('[webhook/kie] signature verification failed');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const taskId = (body.data as Record<string, unknown>)?.taskId;
  const state = (body.data as Record<string, unknown>)?.state;
  console.log(`[webhook/kie] received: taskId=${taskId} state=${state ?? 'n/a'}`);

  after(async () => {
    try {
      await processKieWebhook(body);
    } catch (err) {
      console.error('[webhook/kie] processing error', err);
    }
  });

  return NextResponse.json({ received: true });
}

async function processKieWebhook(body: Record<string, unknown>) {
  const data = body.data as Record<string, unknown> | undefined;
  if (!data) {
    console.warn('[webhook/kie] no data field in payload');
    return;
  }

  const taskId = data.taskId as string | undefined;
  if (!taskId) {
    console.warn('[webhook/kie] no taskId in payload');
    return;
  }

  const supabase = createServiceClient();

  // Determine outcome: Seedance/Kling use `data.state`, Veo uses `body.code` + `data.info`
  const state = data.state as string | undefined;
  const isVeoSuccess = !state && body.code === 200 && data.info;

  if (state === 'success' || isVeoSuccess) {
    const resultUrls = isVeoSuccess
      ? extractVeoUrls(data.info as Record<string, unknown>)
      : parseResultUrls(data.resultJson as string | undefined);
    console.log(`[webhook/kie] success: taskId=${taskId} urls=${resultUrls.length}`);

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'succeeded',
        result_urls: resultUrls,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq('vendor_job_id', taskId)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/kie] update error', error);
      return;
    }
    if (count === 0) {
      console.warn(`[webhook/kie] 0 rows matched for taskId=${taskId} — vendor_job_id may not match or job already completed`);
      return;
    }
    console.log(`[webhook/kie] updated ${count} row(s) for taskId=${taskId}`);

    // Persist results and generate covers
    const { data: job } = await supabase
      .from('jobs')
      .select('id, workspace_id, result_urls, result_type')
      .eq('vendor_job_id', taskId)
      .single();

    if (job && job.result_urls?.length) {
      try {
        await persistResults(job);
        await captureJobCredits(job.id);
      } catch (err) {
        console.error(`[webhook/kie] persist/capture error for job=${job.id}:`, err);
        await releaseJobCredits(job.id);
      }
    }
  } else if (state === 'fail' || (body.code && body.code !== 200)) {
    const failMsg = (data.failMsg as string) || (data.failCode as string) || (body.msg as string) || 'Unknown error';

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'failed',
        error_message: failMsg,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq('vendor_job_id', taskId)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/kie] update error', error);
    } else if (count === 0) {
      console.warn(`[webhook/kie] 0 rows matched for failed taskId=${taskId}`);
    }

    // Release reserved credits for the failed job
    const { data: failedJob } = await supabase
      .from('jobs')
      .select('id')
      .eq('vendor_job_id', taskId)
      .single();
    if (failedJob) await releaseJobCredits(failedJob.id);
  }
  // state === 'waiting' → still processing, ignore
}

/** Seedance/Kling: resultJson is a JSON string containing `resultUrls` or `result_urls`. */
function parseResultUrls(resultJson: string | undefined): string[] {
  if (!resultJson) return [];
  try {
    const parsed = JSON.parse(resultJson);
    return parsed.resultUrls ?? parsed.result_urls ?? [];
  } catch {
    console.warn('[webhook/kie] failed to parse resultJson:', resultJson);
    return [];
  }
}

/** Veo: results are in `data.info.resultUrls` or `data.info.result_urls` directly. */
function extractVeoUrls(info: Record<string, unknown>): string[] {
  return (info.resultUrls ?? info.result_urls ?? []) as string[];
}
