'use client';

import { useState, useRef, useCallback } from 'react';

interface TTSPreviewState {
  audioUrl: string | null;
  isGenerating: boolean;
  isPlaying: boolean;
  duration: number | null;
}

function getAudioDuration(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    const timeout = setTimeout(() => resolve(null), 3000);
    audio.onloadedmetadata = () => {
      clearTimeout(timeout);
      resolve(audio.duration);
    };
    audio.onerror = () => { clearTimeout(timeout); resolve(null); };
  });
}

export function useTTSPreview() {
  const [state, setState] = useState<TTSPreviewState>({
    audioUrl: null,
    isGenerating: false,
    isPlaying: false,
    duration: null,
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const generatePreview = useCallback(async (text: string, voiceId: string): Promise<string | null> => {
    setState(s => ({ ...s, isGenerating: true }));

    try {
      const res = await fetch('/api/elevenlabs/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceId }),
      });

      if (!res.ok) {
        // Mock fallback: create a silent audio blob for demo
        const ctx = new AudioContext();
        const wordCount = text.trim().split(/\s+/).length;
        const estimatedDuration = Math.min(Math.max(wordCount * 0.4, 2), 50);
        const buffer = ctx.createBuffer(1, ctx.sampleRate * estimatedDuration, ctx.sampleRate);
        const wav = audioBufferToWav(buffer);
        const blob = new Blob([wav], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        await ctx.close();

        setState(s => ({ ...s, audioUrl: url, isGenerating: false, duration: estimatedDuration }));
        return url;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const dur = await getAudioDuration(url);
      setState(s => ({ ...s, audioUrl: url, isGenerating: false, duration: dur }));
      return url;
    } catch {
      setState(s => ({ ...s, isGenerating: false }));
      return null;
    }
  }, []);

  const play = useCallback(() => {
    if (!state.audioUrl) return;
    if (audioRef.current) { audioRef.current.pause(); }
    const a = new Audio(state.audioUrl);
    audioRef.current = a;
    a.onended = () => setState(s => ({ ...s, isPlaying: false }));
    a.onpause = () => setState(s => ({ ...s, isPlaying: false }));
    a.play();
    setState(s => ({ ...s, isPlaying: true }));
  }, [state.audioUrl]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setState(s => ({ ...s, isPlaying: false }));
  }, []);

  const reset = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setState({ audioUrl: null, isGenerating: false, isPlaying: false, duration: null });
  }, []);

  return { ...state, generatePreview, play, stop, reset };
}

// Minimal WAV encoder for mock TTS
function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const data = buffer.getChannelData(0);
  const dataLength = data.length * bytesPerSample;
  const bufferLength = 44 + dataLength;
  const wav = new ArrayBuffer(bufferLength);
  const view = new DataView(wav);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, bufferLength - 8, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < data.length; i++) {
    const sample = Math.max(-1, Math.min(1, data[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
    offset += 2;
  }

  return wav;
}
