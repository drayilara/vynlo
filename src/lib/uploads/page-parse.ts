export interface PageImageCandidate {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface ParsedPage {
  title?: string;
  images: PageImageCandidate[];
}

const MAX_CANDIDATES = 8;

/**
 * Shopify product pages expose clean JSON at {origin}/products/{handle}.json.
 * Returns that URL if the page URL looks like a Shopify product page, else null.
 */
export function shopifyProductJsonUrl(pageUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(pageUrl);
  } catch {
    return null;
  }
  const match = url.pathname.match(/^(?:\/[a-z]{2}(?:-[a-z]{2})?)?(?:\/collections\/[^/]+)?\/products\/([^/]+?)(?:\.json)?\/?$/i);
  if (!match) return null;
  return `${url.origin}/products/${match[1]}.json`;
}

export function parseShopifyProductJson(json: unknown): ParsedPage | null {
  if (!json || typeof json !== 'object') return null;
  const product = (json as { product?: unknown }).product;
  if (!product || typeof product !== 'object') return null;
  const p = product as { title?: unknown; images?: unknown };

  const images: PageImageCandidate[] = [];
  if (Array.isArray(p.images)) {
    for (const img of p.images) {
      if (!img || typeof img !== 'object') continue;
      const { src, alt, width, height } = img as { src?: unknown; alt?: unknown; width?: unknown; height?: unknown };
      if (typeof src !== 'string' || !/^https?:\/\//i.test(src)) continue;
      images.push({
        url: src,
        alt: typeof alt === 'string' ? alt : undefined,
        width: typeof width === 'number' ? width : undefined,
        height: typeof height === 'number' ? height : undefined,
      });
      if (images.length >= MAX_CANDIDATES) break;
    }
  }
  if (images.length === 0) return null;

  return {
    title: typeof p.title === 'string' ? p.title : undefined,
    images,
  };
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&#x0*27;/gi, "'");
}

function resolveUrl(raw: string, baseUrl: string): string | null {
  try {
    const url = new URL(raw, baseUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Matches <meta property|name="KEY" content="..."> in either attribute order, single or double quotes. */
function metaContents(html: string, key: string): string[] {
  const out: string[] = [];
  const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`<meta[^>]*(?:property|name)\\s*=\\s*["']${k}["'][^>]*content\\s*=\\s*["']([^"']+)["']`, 'gi'),
    new RegExp(`<meta[^>]*content\\s*=\\s*["']([^"']+)["'][^>]*(?:property|name)\\s*=\\s*["']${k}["']`, 'gi'),
  ];
  for (const re of patterns) {
    for (const m of html.matchAll(re)) out.push(decodeEntities(m[1].trim()));
  }
  return out;
}

interface JsonLdProduct {
  name?: string;
  images: string[];
}

function extractJsonLdImageUrls(image: unknown): string[] {
  if (typeof image === 'string') return [image];
  if (Array.isArray(image)) return image.flatMap(extractJsonLdImageUrls);
  if (image && typeof image === 'object') {
    const url = (image as { url?: unknown; contentUrl?: unknown }).url
      ?? (image as { contentUrl?: unknown }).contentUrl;
    if (typeof url === 'string') return [url];
  }
  return [];
}

function findJsonLdProduct(node: unknown): JsonLdProduct | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJsonLdProduct(item);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const type = obj['@type'];
  const isProduct = type === 'Product' || (Array.isArray(type) && type.includes('Product'));
  if (isProduct) {
    return {
      name: typeof obj.name === 'string' ? obj.name : undefined,
      images: extractJsonLdImageUrls(obj.image),
    };
  }
  if (obj['@graph']) return findJsonLdProduct(obj['@graph']);
  return null;
}

function parseJsonLd(html: string): JsonLdProduct | null {
  const re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    try {
      const product = findJsonLdProduct(JSON.parse(m[1].trim()));
      if (product && (product.images.length > 0 || product.name)) return product;
    } catch {
      // malformed JSON-LD block — skip
    }
  }
  return null;
}

/** Amazon-style product images: data-old-hires, data-a-dynamic-image JSON attr, hiRes gallery JSON. */
function amazonImageUrls(html: string): string[] {
  const out: string[] = [];

  const oldHires = html.match(/data-old-hires\s*=\s*["']([^"']+)["']/i);
  if (oldHires) out.push(decodeEntities(oldHires[1]));

  const dynamic = html.match(/data-a-dynamic-image\s*=\s*(["'])([\s\S]*?)\1/i);
  if (dynamic) {
    try {
      const map = JSON.parse(decodeEntities(dynamic[2])) as Record<string, [number, number]>;
      const sorted = Object.entries(map)
        .filter(([url]) => /^https?:\/\//i.test(url))
        .sort((a, b) => (b[1]?.[0] ?? 0) * (b[1]?.[1] ?? 0) - (a[1]?.[0] ?? 0) * (a[1]?.[1] ?? 0));
      if (sorted[0]) out.push(sorted[0][0]);
    } catch {
      // malformed attribute — skip
    }
  }

  for (const m of html.matchAll(/"hiRes"\s*:\s*"(https?:[^"]+)"/g)) {
    out.push(m[1]);
  }

  return out;
}

/** True when the body looks like a bot wall / robot check instead of a real page. */
export function detectBotWall(html: string): boolean {
  return /Robot Check|api-services-support@amazon|captcha/i.test(html);
}

/**
 * Extracts product image candidates and a title from an HTML page.
 * Priority: JSON-LD Product → og:image (all occurrences) → twitter:image → Amazon-style markup.
 * Title: JSON-LD name → og:title → productTitle span → <title>.
 */
export function parseHtmlForImages(html: string, baseUrl: string): ParsedPage {
  const jsonLd = parseJsonLd(html);

  const rawUrls: string[] = [
    ...(jsonLd?.images ?? []),
    ...metaContents(html, 'og:image:secure_url'),
    ...metaContents(html, 'og:image'),
    ...metaContents(html, 'twitter:image'),
    ...amazonImageUrls(html),
  ];

  const seen = new Set<string>();
  const images: PageImageCandidate[] = [];
  for (const raw of rawUrls) {
    const resolved = resolveUrl(raw, baseUrl);
    if (!resolved || seen.has(resolved)) continue;
    seen.add(resolved);
    images.push({ url: resolved });
    if (images.length >= MAX_CANDIDATES) break;
  }

  let title = jsonLd?.name || metaContents(html, 'og:title')[0];
  if (!title) {
    const productTitle = html.match(/<span[^>]*id\s*=\s*["']productTitle["'][^>]*>([\s\S]*?)<\/span>/i);
    if (productTitle) title = decodeEntities(productTitle[1].trim()).replace(/\s+/g, ' ');
  }
  if (!title) {
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (m) {
      title = decodeEntities(m[1].trim())
        .replace(/\s+/g, ' ')
        .replace(/^Amazon\.[a-z.]+\s*:\s*/i, '');
    }
  }

  return { title: title || undefined, images };
}
