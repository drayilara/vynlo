/**
 * Resize an image buffer to fit within LLM API size limits.
 * Progressively reduces quality and dimensions until under the target size.
 * Returns the original buffer if already small enough.
 */

const DEFAULT_MAX_BYTES = 4.5 * 1024 * 1024; // 4.5 MB — safe margin under Anthropic's 5 MB limit
const MAX_DIMENSION = 2048;

export async function resizeForLLM(
  buf: Uint8Array,
  maxBytes = DEFAULT_MAX_BYTES,
): Promise<{ data: Uint8Array; mime: string }> {
  if (buf.byteLength <= maxBytes) {
    return { data: buf, mime: 'image/jpeg' };
  }

  const sharp = (await import('sharp')).default;

  // Step 1: resize to max dimension + high quality JPEG
  let result = await sharp(buf)
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();

  if (result.byteLength <= maxBytes) {
    return { data: new Uint8Array(result), mime: 'image/jpeg' };
  }

  // Step 2: reduce quality progressively
  for (const quality of [70, 55, 40]) {
    result = await sharp(buf)
      .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer();

    if (result.byteLength <= maxBytes) {
      return { data: new Uint8Array(result), mime: 'image/jpeg' };
    }
  }

  // Step 3: shrink dimensions further
  result = await sharp(buf)
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 50 })
    .toBuffer();

  return { data: new Uint8Array(result), mime: 'image/jpeg' };
}
