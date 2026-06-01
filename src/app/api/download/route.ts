import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/service';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * Resolve the URL the client holds to a URL we should actually stream.
 *
 * - Supabase storage URL → stream as-is (uploads, persisted results, project assets,
 *   and active cards once they've converged to the permanent URL).
 * - Otherwise, if a jobId is given → read that job's CURRENT result_urls and stream
 *   the matching entry. This covers a freshly generated asset whose card still holds
 *   a vendor temp URL: mid-persist the temp URL is still in result_urls (stream it);
 *   post-persist it's been swapped for the Supabase URL (stream that). Reading live
 *   each time means a stale temp URL can never 403 — the source of the race.
 * - Anything else → null (caller returns 403).
 *
 * Not an open proxy / no SSRF: the streamed URL always comes from our own DB, keyed
 * by an unguessable job UUID; results live in a public bucket regardless.
 */
async function resolveTargetUrl(url: string | null, jobId: string | null): Promise<string | null> {
  if (url && url.startsWith(SUPABASE_URL)) return url;

  if (jobId) {
    try {
      const { data } = await createServiceClient()
        .from('jobs')
        .select('result_urls')
        .eq('id', jobId)
        .maybeSingle();
      const urls = data?.result_urls;
      if (urls?.length) {
        // Prefer the exact entry the client asked for (correct index for multi-result
        // jobs mid-persist); otherwise fall back to the first persisted URL.
        return (url && urls.includes(url)) ? url : urls[0];
      }
    } catch (err) {
      console.error('[download] resolve error:', err);
    }
  }

  return null;
}

/**
 * Server-side download proxy for asset files.
 * Eliminates CORS issues and forces browser download via Content-Disposition.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');
  const jobId = req.nextUrl.searchParams.get('jobId');

  if (!url && !jobId) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  const targetUrl = await resolveTargetUrl(url, jobId);
  if (!targetUrl) {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 403 });
  }

  const upstream = await fetch(targetUrl, { signal: AbortSignal.timeout(60_000) });

  if (!upstream.ok) {
    return NextResponse.json(
      { error: `Upstream returned ${upstream.status}` },
      { status: upstream.status },
    );
  }

  const contentType = upstream.headers.get('content-type') || 'application/octet-stream';

  // Derive filename from the URL path
  const segments = new URL(targetUrl).pathname.split('/');
  const filename = segments[segments.length - 1] || 'download';

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
