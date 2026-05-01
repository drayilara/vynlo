/**
 * Cover generation for images (Sharp resize to WebP thumbnail).
 * Sharp is dynamically imported to avoid bundling at module level.
 */

/**
 * Generate a 480px-wide WebP thumbnail from an image buffer.
 * Returns null if generation fails.
 */
export async function generateImageCover(buffer: Buffer): Promise<Buffer | null> {
  try {
    const sharp = (await import('sharp')).default;
    return await sharp(buffer)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch (err) {
    console.error('[cover] image cover generation failed:', err);
    return null;
  }
}

const VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

/** Check if a content-type string is a video MIME type. */
export function isVideoMime(ct: string | null): boolean {
  if (!ct) return false;
  const base = ct.split(';')[0].trim();
  return VIDEO_MIMES.has(base);
}
