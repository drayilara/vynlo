export const AUDIO_RESTRICTIONS = {
  ALLOWED_EXTENSIONS: ['.wav', '.mp3', '.m4a', '.webm', '.ogg'],
  ALLOWED_MIME_TYPES: [
    'audio/wav', 'audio/wave', 'audio/x-wav',
    'audio/mpeg', 'audio/mp3',
    'audio/mp4', 'audio/x-m4a', 'audio/m4a',
    'audio/webm',
    'audio/ogg',
  ],
  MAX_SIZE_BYTES: 12 * 1024 * 1024,
  MAX_SIZE_DISPLAY: '12 MB',
  MAX_DURATION_SECONDS: 50,
  ERRORS: {
    INVALID_TYPE: 'Please upload a valid audio file (WAV, MP3, M4A, WebM, or OGG)',
    TOO_LARGE: 'Audio file must be under 12 MB',
    TOO_LONG: 'Audio must be 50 seconds or less',
  },
} as const;

export const AUDIO_ACCEPT_STRING = '.wav,.mp3,.m4a,.webm,.ogg';

export const FORMAT_TO_MIMES: Record<string, string[]> = {
  wav: ['audio/wav', 'audio/wave', 'audio/x-wav'],
  mp3: ['audio/mpeg', 'audio/mp3'],
  m4a: ['audio/mp4', 'audio/x-m4a', 'audio/m4a'],
  webm: ['audio/webm'],
  ogg: ['audio/ogg'],
};
