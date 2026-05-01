/** Max supported audio duration (seconds) per lip sync model. */
export const LIPSYNC_MAX_AUDIO: Record<string, number> = {
  seedance2: 15,
  'omnihuman1.5': 35,
  heygen: 600,
};

/** Returns model IDs that support the given audio duration. */
export function getCompatibleModelIds(audioDuration: number): string[] {
  return Object.entries(LIPSYNC_MAX_AUDIO)
    .filter(([, max]) => audioDuration <= max)
    .map(([id]) => id);
}
