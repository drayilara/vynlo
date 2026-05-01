'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export interface UseAudioPlayerReturn {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  formattedTime: string;
  formattedCurrentTime: string;
  formattedDuration: string;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  reset: () => void;
}

export function useAudioPlayer(audioUrl: string | null, externalDuration?: number): UseAudioPlayerReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(externalDuration ?? 0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const getAudio = useCallback(() => {
    if (!audioRef.current && audioUrl) {
      const a = new Audio(audioUrl);
      a.onloadedmetadata = () => {
        if (!externalDuration) setDuration(a.duration);
      };
      a.ontimeupdate = () => setCurrentTime(a.currentTime);
      a.onplay = () => setIsPlaying(true);
      a.onpause = () => setIsPlaying(false);
      a.onended = () => { setIsPlaying(false); setCurrentTime(0); };
      audioRef.current = a;
    }
    return audioRef.current;
  }, [audioUrl, externalDuration]);

  // Sync external duration when it changes
  useEffect(() => {
    if (externalDuration) setDuration(externalDuration);
  }, [externalDuration]);

  // Eagerly load duration when URL is set and no external duration provided
  useEffect(() => {
    if (audioUrl && !externalDuration) {
      getAudio();
    }
  }, [audioUrl, externalDuration, getAudio]);

  // Cleanup on URL change
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      setCurrentTime(0);
      if (externalDuration) setDuration(externalDuration);
    };
  }, [audioUrl, externalDuration]);

  const play = useCallback(() => { getAudio()?.play(); }, [getAudio]);
  const pause = useCallback(() => { getAudio()?.pause(); }, [getAudio]);
  const toggle = useCallback(() => {
    const a = getAudio();
    if (!a) return;
    a.paused ? a.play() : a.pause();
  }, [getAudio]);
  const seek = useCallback((time: number) => {
    const a = getAudio();
    if (a) a.currentTime = time;
  }, [getAudio]);
  const reset = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    formattedTime: `${formatTime(currentTime)} / ${formatTime(duration)}`,
    formattedCurrentTime: formatTime(currentTime),
    formattedDuration: formatTime(duration),
    play,
    pause,
    toggle,
    seek,
    reset,
  };
}
