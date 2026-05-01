import { AUDIO_RESTRICTIONS } from './audio-constants';

type AudioValidationResult =
  | { valid: true; duration?: number }
  | { valid: false; error: string; duration?: number };

export function validateAudioFile(
  file: File,
  options?: { allowedFormats?: string[]; maxSizeBytes?: number },
): AudioValidationResult {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  if (!(AUDIO_RESTRICTIONS.ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { valid: false, error: AUDIO_RESTRICTIONS.ERRORS.INVALID_TYPE };
  }

  const maxSize = options?.maxSizeBytes ?? AUDIO_RESTRICTIONS.MAX_SIZE_BYTES;
  if (file.size > maxSize) {
    const sizeMB = Math.round(maxSize / (1024 * 1024));
    return { valid: false, error: `Audio file must be under ${sizeMB} MB` };
  }

  return { valid: true };
}

export function validateAudioDuration(
  file: File,
  maxDuration?: number,
  minDuration?: number,
): Promise<AudioValidationResult> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();

    const cleanup = () => {
      URL.revokeObjectURL(url);
      audio.removeAttribute('src');
      audio.load();
    };

    const timeout = setTimeout(() => {
      cleanup();
      resolve({ valid: true });
    }, 3000);

    audio.onloadedmetadata = () => {
      clearTimeout(timeout);
      const dur = audio.duration;
      cleanup();

      if (maxDuration && dur > maxDuration) {
        const label = maxDuration >= 60 ? `${Math.round(maxDuration / 60)} minutes` : `${maxDuration} seconds`;
        resolve({ valid: false, error: `Audio must be ${label} or less`, duration: dur });
        return;
      }
      if (minDuration && dur < minDuration) {
        resolve({ valid: false, error: `Audio must be at least ${minDuration} seconds`, duration: dur });
        return;
      }
      resolve({ valid: true, duration: dur });
    };

    audio.onerror = () => {
      clearTimeout(timeout);
      cleanup();
      resolve({ valid: false, error: 'Could not read audio file' });
    };

    audio.src = url;
  });
}

export function validateAudioBlob(blob: Blob): AudioValidationResult {
  if (blob.size > AUDIO_RESTRICTIONS.MAX_SIZE_BYTES) {
    return { valid: false, error: AUDIO_RESTRICTIONS.ERRORS.TOO_LARGE };
  }
  return { valid: true };
}
