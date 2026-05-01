import { after, NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';
import { persistResults } from '@/lib/job-engine/persist-result';
import { captureJobCredits, releaseJobCredits } from '@/lib/job-engine/billing';

/**
 * POST /api/webhooks/heygen
 * Receives HeyGen video generation callbacks on completion.
 *
 * Expected payload shapes:
 *   Event-based: { event_type, event_data: { video_id, url, callback_id, ... } }
 *   Status-based: { data: { video_id, status, video_url, callback_id, failure_message } }
 */
export async function POST(req: NextRequest) {
  const body = await req.json();

  const videoId = body.event_data?.video_id ?? body.data?.video_id;
  const eventType = body.event_type ?? body.data?.status;
  console.log(`[webhook/heygen] received: video_id=${videoId} event=${eventType}`);

  after(async () => {
    try {
      await processHeyGenWebhook(body);
    } catch (err) {
      console.error('[webhook/heygen] processing error', err);
    }
  });

  return NextResponse.json({ received: true });
}

async function processHeyGenWebhook(body: Record<string, unknown>) {
  // Normalize: HeyGen may use event_data (event-based) or data (status-based)
  const eventData = (body.event_data ?? body.data) as Record<string, unknown> | undefined;
  if (!eventData) {
    console.warn('[webhook/heygen] no event_data or data field in payload');
    return;
  }

  const videoId = eventData.video_id as string | undefined;
  const callbackId = eventData.callback_id as string | undefined;
  if (!videoId && !callbackId) {
    console.warn('[webhook/heygen] no video_id or callback_id in payload');
    return;
  }

  const supabase = createServiceClient();

  // Determine status: event-based uses event_type, status-based uses data.status
  const status = (body.event_type as string) ?? (eventData.status as string);
  const isSuccess = status === 'avatar_video.success' || status === 'completed';
  const isFail = status === 'avatar_video.fail' || status === 'failed';

  // Match by callback_id (our internal job ID) first, fall back to vendor_job_id
  const matchCol = callbackId ? 'id' : 'vendor_job_id';
  const matchVal = callbackId || videoId;

  if (isSuccess) {
    const videoUrl = (eventData.url ?? eventData.video_url) as string | undefined;
    const resultUrls = videoUrl ? [videoUrl] : [];
    console.log(`[webhook/heygen] success: video_id=${videoId} urls=${resultUrls.length}`);

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'succeeded',
        result_urls: resultUrls,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq(matchCol, matchVal)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/heygen] update error', error);
      return;
    }
    if (count === 0) {
      console.warn(`[webhook/heygen] 0 rows matched for ${matchCol}=${matchVal}`);
      return;
    }
    console.log(`[webhook/heygen] updated ${count} row(s)`);

    // Persist results and generate covers
    const { data: job } = await supabase
      .from('jobs')
      .select('id, workspace_id, result_urls, result_type')
      .eq(matchCol, matchVal)
      .single();

    if (job && job.result_urls?.length) {
      try {
        await persistResults(job);
        await captureJobCredits(job.id);
      } catch (err) {
        console.error(`[webhook/heygen] persist/capture error for job=${job.id}:`, err);
        await releaseJobCredits(job.id);
      }
    }
  } else if (isFail) {
    const errorMsg = (eventData.error ?? eventData.failure_message ?? eventData.message ?? 'HeyGen generation failed') as string;

    const { error, count } = await supabase
      .from('jobs')
      .update({
        status: 'failed',
        error_message: errorMsg,
        completed_at: new Date().toISOString(),
      }, { count: 'exact' })
      .eq(matchCol, matchVal)
      .eq('status', 'running');

    if (error) {
      console.error('[webhook/heygen] update error', error);
    } else if (count === 0) {
      console.warn(`[webhook/heygen] 0 rows matched for failed ${matchCol}=${matchVal}`);
    }

    // Release reserved credits for the failed job
    const { data: failedJob } = await supabase
      .from('jobs')
      .select('id')
      .eq(matchCol, matchVal)
      .single();
    if (failedJob) await releaseJobCredits(failedJob.id);
  }
}
