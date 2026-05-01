'use client';

import { useState, useRef, useCallback } from 'react';

interface VoiceChangerState {
  transformedUrl: string | null;
  isTransforming: boolean;
  isPlaying: boolean;
}

export function useVoiceChanger() {
  const [state, setState] = useState<VoiceChangerState>({
    transformedUrl: null,
    isTransforming: false,
    isPlaying: false,
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const transform = useCallback(async (audioUrl: string, voiceId: string): Promise<string | null> => {
    setState(s => ({ ...s, isTransforming: true }));

    try {
      // Fetch the blob from the local object URL and send as multipart form
      const audioBlob = await fetch(audioUrl).then(r => r.blob());
      const form = new FormData();
      form.append('audio', audioBlob, 'audio.wav');
      form.append('voiceId', voiceId);

      const res = await fetch('/api/elevenlabs/voice-changer', {
        method: 'POST',
        body: form,
      });

      if (!res.ok) {
        // Mock fallback: return the original audio as "transformed" for demo
        setState(s => ({ ...s, transformedUrl: audioUrl, isTransforming: false }));
        return audioUrl;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setState(s => ({ ...s, transformedUrl: url, isTransforming: false }));
      return url;
    } catch {
      // Mock fallback
      setState(s => ({ ...s, transformedUrl: audioUrl, isTransforming: false }));
      return audioUrl;
    }
  }, []);

  const play = useCallback(() => {
    if (!state.transformedUrl) return;
    if (audioRef.current) audioRef.current.pause();
    const a = new Audio(state.transformedUrl);
    audioRef.current = a;
    a.onended = () => setState(s => ({ ...s, isPlaying: false }));
    a.onpause = () => setState(s => ({ ...s, isPlaying: false }));
    a.play();
    setState(s => ({ ...s, isPlaying: true }));
  }, [state.transformedUrl]);

  const stop = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    setState(s => ({ ...s, isPlaying: false }));
  }, []);

  const reset = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setState({ transformedUrl: null, isTransforming: false, isPlaying: false });
  }, []);

  return { ...state, transform, play, stop, reset };
}
