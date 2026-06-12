import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export type SafeFetchErrorCode =
  | 'invalid_url'
  | 'blocked'
  | 'timeout'
  | 'too_large'
  | 'bad_status'
  | 'bad_type'
  | 'too_many_redirects'
  | 'fetch_failed';

export class SafeFetchError extends Error {
  code: SafeFetchErrorCode;
  status?: number;

  constructor(code: SafeFetchErrorCode, message: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

interface SafeFetchOptions {
  maxBytes: number;
  timeoutMs: number;
  /** If set, reject responses whose Content-Type (base, lowercased) is not in this list. */
  allowedContentTypes?: string[];
  maxRedirects?: number;
  /** Pass responses with a missing/octet-stream Content-Type through the type gate; caller sniffs the body. */
  allowUnknownContentType?: boolean;
}

// Some sites (e.g. Amazon) omit the Content-Type header or block requests without a browser UA.
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Accept: 'image/*,text/html,application/json;q=0.9,*/*;q=0.8',
};

export interface SafeFetchResult {
  buffer: Buffer;
  contentType: string;
  finalUrl: string;
}

// Local dev runs Supabase on 127.0.0.1 — blocking private ranges would break the piped-asset flow.
const SKIP_PRIVATE_CHECK = process.env.NODE_ENV === 'development';

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr4(ip: number, base: string, bits: number): boolean {
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ip & mask) === (ipv4ToInt(base) & mask);
}

const BLOCKED_V4: Array<[string, number]> = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

function isBlockedIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === 0xffffffff) return true;
  return BLOCKED_V4.some(([base, bits]) => inCidr4(n, base, bits));
}

function isBlockedIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  // IPv4-mapped (::ffff:a.b.c.d) — re-check against the v4 list
  const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedIPv4(mapped[1]);
  if (lower === '::' || lower === '::1') return true;
  // fc00::/7 (unique local), fe80::/10 (link-local), 64:ff9b::/96 (NAT64)
  if (/^f[cd]/.test(lower)) return true;
  if (/^fe[89ab]/.test(lower)) return true;
  if (lower.startsWith('64:ff9b:')) return true;
  return false;
}

function isBlockedAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isBlockedIPv4(ip);
  if (version === 6) return isBlockedIPv6(ip);
  return true;
}

async function assertSafeHost(url: URL): Promise<void> {
  if (url.username || url.password) {
    throw new SafeFetchError('invalid_url', 'URLs with credentials are not allowed');
  }
  if (SKIP_PRIVATE_CHECK) return;

  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host)) {
    if (isBlockedAddress(host)) throw new SafeFetchError('blocked', 'That address is not allowed');
    return;
  }
  let addresses;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new SafeFetchError('fetch_failed', 'Could not resolve that host');
  }
  if (addresses.length === 0 || addresses.some(a => isBlockedAddress(a.address))) {
    throw new SafeFetchError('blocked', 'That address is not allowed');
  }
}

const IMAGE_SIGNATURES: Array<{ mime: string; test: (b: Buffer) => boolean }> = [
  { mime: 'image/png', test: b => b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: 'image/jpeg', test: b => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/gif', test: b => b.length >= 4 && b.subarray(0, 4).toString('ascii') === 'GIF8' },
  { mime: 'image/webp', test: b => b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
  { mime: 'image/bmp', test: b => b.length >= 2 && b.subarray(0, 2).toString('ascii') === 'BM' },
  { mime: 'image/tiff', test: b => b.length >= 4 && ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00) || (b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a)) },
];

/** Returns the image MIME type detected from magic bytes, or null if not a known image format. */
export function sniffImageMime(buffer: Buffer): string | null {
  for (const sig of IMAGE_SIGNATURES) {
    if (sig.test(buffer)) return sig.mime;
  }
  return null;
}

async function readBodyCapped(res: Response, maxBytes: number): Promise<Buffer> {
  const lengthHeader = Number(res.headers.get('content-length'));
  if (Number.isFinite(lengthHeader) && lengthHeader > maxBytes) {
    throw new SafeFetchError('too_large', `File too large (max ${Math.round(maxBytes / 1024 / 1024)}MB)`);
  }
  if (!res.body) return Buffer.alloc(0);

  const reader = res.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new SafeFetchError('too_large', `File too large (max ${Math.round(maxBytes / 1024 / 1024)}MB)`);
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}

/**
 * Fetches a user-supplied URL with SSRF protection: http(s) only, private/reserved
 * address blocking re-validated on every redirect hop, manual redirect following,
 * and a streaming size cap.
 *
 * Residual risk: DNS rebinding between lookup and fetch (TOCTOU). Acceptable baseline;
 * harden later with an undici Agent that pins the resolved IP if needed.
 */
export async function safeFetch(rawUrl: string, opts: SafeFetchOptions): Promise<SafeFetchResult> {
  const maxRedirects = opts.maxRedirects ?? 3;
  const deadline = AbortSignal.timeout(opts.timeoutMs);

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new SafeFetchError('invalid_url', 'That is not a valid link');
  }

  let res: Response | null = null;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new SafeFetchError('invalid_url', 'Only http(s) links are supported');
    }
    await assertSafeHost(url);

    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal: deadline,
        headers: BROWSER_HEADERS,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'TimeoutError') {
        throw new SafeFetchError('timeout', 'Timed out fetching that link');
      }
      throw new SafeFetchError('fetch_failed', 'Failed to fetch that link');
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new SafeFetchError('bad_status', `Link returned ${res.status}`, res.status);
      res.body?.cancel().catch(() => {});
      url = new URL(location, url);
      res = null;
      continue;
    }
    break;
  }

  if (!res) throw new SafeFetchError('too_many_redirects', 'Too many redirects');

  if (!res.ok) {
    throw new SafeFetchError('bad_status', `Link returned ${res.status}`, res.status);
  }

  const contentType = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || 'application/octet-stream';
  const unknownType = contentType === 'application/octet-stream';
  if (
    opts.allowedContentTypes &&
    !opts.allowedContentTypes.includes(contentType) &&
    !(unknownType && opts.allowUnknownContentType)
  ) {
    res.body?.cancel().catch(() => {});
    throw new SafeFetchError('bad_type', `Link returned ${contentType}`);
  }

  let buffer: Buffer;
  try {
    buffer = await readBodyCapped(res, opts.maxBytes);
  } catch (err) {
    if (err instanceof SafeFetchError) throw err;
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new SafeFetchError('timeout', 'Timed out fetching that link');
    }
    throw new SafeFetchError('fetch_failed', 'Failed to read that link');
  }

  return { buffer, contentType, finalUrl: url.toString() };
}
