import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ALLOWED_TYPES, MIME_TO_EXT, resolveWorkspaceId, storeAndTrack } from '@/lib/uploads/ingest';
import { safeFetch, sniffImageMime, SafeFetchError } from '@/lib/uploads/safe-fetch';
import { shopifyProductJsonUrl, parseShopifyProductJson, parseHtmlForImages, detectBotWall } from '@/lib/uploads/page-parse';

const MAX_IMAGE_BYTES = 50 * 1024 * 1024; // server ceiling; callers may request less
const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const MAX_SHOPIFY_JSON_BYTES = 3 * 1024 * 1024;
const FETCH_TIMEOUT = 15_000;

const HTML_TYPES = ['text/html', 'application/xhtml+xml'];

function errorResponse(err: unknown): NextResponse {
  if (err instanceof SafeFetchError) {
    const message =
      err.code === 'blocked' || err.code === 'fetch_failed' ? "That link can't be reached"
      : err.code === 'timeout' ? 'Timed out fetching that link'
      : err.code === 'invalid_url' ? 'That is not a valid link'
      : err.code === 'too_many_redirects' ? "That link can't be reached"
      : err.code === 'bad_status' && (err.status === 401 || err.status === 403)
        ? 'That site blocked access — try saving the image and uploading it'
      : err.code === 'bad_status' ? "That link can't be reached"
      : err.code === 'too_large' ? err.message
      : "That link isn't an image or product page";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  console.error('[resolve-url] unexpected error:', err);
  return NextResponse.json({ error: 'Failed to fetch that link' }, { status: 500 });
}

function sanitizeBasename(url: string): string {
  try {
    const base = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
    const noExt = base.replace(/\.[a-z0-9]+$/i, '');
    const clean = noExt.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
    return clean || 'image';
  } catch {
    return 'image';
  }
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null) as {
    url?: string; type?: string; max_bytes?: number; allowed_mime?: string[]; workspace_id?: string;
  } | null;

  if (!body?.url || typeof body.url !== 'string') {
    return NextResponse.json({ error: 'url is required' }, { status: 400 });
  }
  if (body.type !== 'image') {
    return NextResponse.json({ error: 'type must be "image"' }, { status: 400 });
  }

  // Intersect caller restrictions with server ceilings
  const maxBytes = Math.min(
    typeof body.max_bytes === 'number' && body.max_bytes > 0 ? body.max_bytes : MAX_IMAGE_BYTES,
    MAX_IMAGE_BYTES,
  );
  const allowedMime = Array.isArray(body.allowed_mime)
    ? ALLOWED_TYPES.image.filter(m => body.allowed_mime!.includes(m))
    : ALLOWED_TYPES.image;
  if (allowedMime.length === 0) {
    return NextResponse.json({ error: 'allowed_mime has no valid image types' }, { status: 400 });
  }

  // Shopify fast path: product pages expose clean JSON with title + images
  const shopifyJsonUrl = shopifyProductJsonUrl(body.url);
  if (shopifyJsonUrl) {
    try {
      const fetched = await safeFetch(shopifyJsonUrl, {
        maxBytes: MAX_SHOPIFY_JSON_BYTES,
        timeoutMs: 10_000,
        allowedContentTypes: ['application/json'],
      });
      const parsed = parseShopifyProductJson(JSON.parse(fetched.buffer.toString('utf8')));
      if (parsed) {
        return NextResponse.json({ kind: 'page', title: parsed.title, images: parsed.images });
      }
    } catch {
      // .json disabled or not actually Shopify — fall through to the generic fetch
    }
  }

  let fetched;
  try {
    fetched = await safeFetch(body.url, {
      maxBytes,
      timeoutMs: FETCH_TIMEOUT,
      allowedContentTypes: [...allowedMime, ...HTML_TYPES],
      allowUnknownContentType: true,
    });
  } catch (err) {
    return errorResponse(err);
  }

  // Unknown content-type (some sites omit the header) — decide the branch from the body itself
  const looksLikeHtml = fetched.contentType === 'application/octet-stream'
    ? /^\s*(<!doctype|<html)/i.test(fetched.buffer.subarray(0, 1024).toString('utf8'))
    : false;

  // HTML page → extract candidates
  if (HTML_TYPES.includes(fetched.contentType) || looksLikeHtml) {
    const html = fetched.buffer.subarray(0, MAX_PAGE_BYTES).toString('utf8');
    const parsed = parseHtmlForImages(html, fetched.finalUrl);
    if (parsed.images.length === 0) {
      if (detectBotWall(html)) {
        return NextResponse.json({ error: 'That site blocked automated access — try pasting the image address instead' }, { status: 400 });
      }
      return NextResponse.json({ error: 'No product images found at that link' }, { status: 400 });
    }
    return NextResponse.json({ kind: 'page', title: parsed.title, images: parsed.images });
  }

  // Image → validate magic bytes, store, return public URL
  const sniffed = sniffImageMime(fetched.buffer);
  if (!sniffed || !allowedMime.includes(sniffed)) {
    return NextResponse.json({ error: "That link isn't an image or product page" }, { status: 400 });
  }

  const service = createServiceClient();
  const workspaceId = await resolveWorkspaceId(service, user.id, body.workspace_id ?? null);
  const ext = MIME_TO_EXT[sniffed] || 'bin';
  const filename = `link_${Date.now()}_${sanitizeBasename(body.url)}.${ext}`;
  const storagePath = `${workspaceId}/image/${filename}`;

  const result = await storeAndTrack(service, {
    buffer: fetched.buffer,
    contentType: sniffed,
    storagePath,
    userId: user.id,
    workspaceId,
    type: 'image',
    filename,
    sizeBytes: fetched.buffer.byteLength,
    visible: true,
  });

  if ('error' in result) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({
    kind: 'image',
    id: result.id,
    url: result.url,
    filename: result.filename,
    size_bytes: result.size_bytes,
    mime_type: sniffed,
  });
}
