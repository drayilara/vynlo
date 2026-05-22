import { createServiceClient } from '@/lib/supabase/service';
import { generateImageCover, isVideoMime } from './generate-cover';
import { getVideoDuration } from './video-duration';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
};

function extFromContentType(ct: string | null): string {
  if (!ct) return 'bin';
  const base = ct.split(';')[0].trim();
  return MIME_TO_EXT[base] || base.split('/')[1] || 'bin';
}

export interface PersistResult {
  storagePaths: string[];
  /** Actual video duration in seconds (first video found), or null for images */
  videoDuration: number | null;
}

/**
 * Downloads vendor result files and persists them to our private `results` bucket.
 * Generates cover thumbnails for images (videos skip cover generation for now).
 * Extracts video duration from MP4 files for per-second billing.
 * Updates `jobs.result_urls`, `jobs.cover_urls`, and `jobs.actual_duration_s`.
 */
export async function persistResults(job: {
  id: string;
  workspace_id: string;
  result_urls: string[];
  result_type: string | null;
}): Promise<PersistResult> {
  if (!job.result_urls.length) return { storagePaths: [], videoDuration: null };

  const supabase = createServiceClient();

  const results = await Promise.all(
    job.result_urls.map(async (url, i) => {
      let storagePath = url;
      let coverPath = '';

      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (!res.ok) {
          console.error(`[persist] failed to fetch result ${i} for job ${job.id}: ${res.status}`);
          return { storagePath: url, coverPath: '', duration: null };
        }

        const contentType = res.headers.get('content-type');
        const ext = extFromContentType(contentType);
        const buffer = Buffer.from(await res.arrayBuffer());
        const path = `${job.workspace_id}/${job.id}/${i}.${ext}`;

        // Upload original and generate cover (images only) in parallel
        const isVideo = isVideoMime(contentType);
        const coverStoragePath = `${job.workspace_id}/${job.id}/cover_${i}.webp`;

        const [uploadResult, coverBuffer] = await Promise.all([
          supabase.storage
            .from('results')
            .upload(path, buffer, {
              contentType: contentType || 'application/octet-stream',
              upsert: true,
            })
            .then(({ error }) => {
              if (error) {
                console.error(`[persist] upload failed for job ${job.id} result ${i}:`, error);
                return null;
              }
              return `${SUPABASE_URL}/storage/v1/object/public/results/${path}`;
            }),
          isVideo ? Promise.resolve(null) : generateImageCover(buffer),
        ]);

        storagePath = uploadResult || url;

        // Upload cover if generated
        if (coverBuffer) {
          const { error: coverError } = await supabase.storage
            .from('results')
            .upload(coverStoragePath, coverBuffer, {
              contentType: 'image/webp',
              upsert: true,
            });

          if (coverError) {
            console.error(`[persist] cover upload failed for job ${job.id} result ${i}:`, coverError);
          } else {
            coverPath = `${SUPABASE_URL}/storage/v1/object/public/results/${coverStoragePath}`;
          }
        }
        // Extract video duration from the buffer we already have (no re-download)
        const duration = isVideo ? getVideoDuration(buffer, contentType) : null;

        return { storagePath, coverPath, duration };
      } catch (err) {
        console.error(`[persist] error for job ${job.id} result ${i}:`, err);
      }

      return { storagePath, coverPath, duration: null };
    }),
  );

  // Use the first non-null video duration found
  const videoDuration = results.find(r => r.duration != null)?.duration ?? null;

  const storagePaths = results.map(r => r.storagePath);
  const coverPaths = results.map(r => r.coverPath);

  // Update job with persisted paths, covers, and actual duration
  const updatePayload: Record<string, unknown> = {
    result_urls: storagePaths,
    cover_urls: coverPaths,
  };
  if (videoDuration != null) {
    updatePayload.actual_duration_s = videoDuration;
  }

  const { error: updateError } = await supabase
    .from('jobs')
    .update(updatePayload)
    .eq('id', job.id);

  if (updateError) {
    console.error(`[persist] failed to update job ${job.id}:`, updateError);
  }

  return { storagePaths, videoDuration };
}
