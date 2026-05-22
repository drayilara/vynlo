import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * Server-side download proxy for Supabase storage assets.
 * Eliminates CORS issues and forces browser download via Content-Disposition.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  // Only proxy URLs from our own Supabase project
  if (!url.startsWith(SUPABASE_URL)) {
    return NextResponse.json({ error: 'Invalid URL' }, { status: 403 });
  }

  const upstream = await fetch(url, { signal: AbortSignal.timeout(60_000) });

  if (!upstream.ok) {
    return NextResponse.json(
      { error: `Upstream returned ${upstream.status}` },
      { status: upstream.status },
    );
  }

  const contentType = upstream.headers.get('content-type') || 'application/octet-stream';

  // Derive filename from the URL path
  const segments = new URL(url).pathname.split('/');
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
