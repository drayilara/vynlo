'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

type RecordingState = 'idle' | 'requesting_permission' | 'recording' | 'recorded';

export interface AudioRecorderState {
  state: RecordingState;
  audioUrl: string | null;
  audioBlob: Blob | null;
  duration: number;
  error: string | null;
  hasPermission: boolean | null;
  isRecording: boolean;
  isRecorded: boolean;
  formattedDuration: string;
  start: () => Promise<void>;
  stop: () => void;
  reset: () => void;
}

function formatDuration(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export function useAudioRecorder(maxDuration?: number): AudioRecorderState {
  const [state, setState] = useState<RecordingState>('idle');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);

  const cleanup = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    recorderRef.current = null;
    chunksRef.current = [];
    durationRef.current = 0;
  }, []);

  useEffect(() => () => {
    cleanup();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [cleanup, audioUrl]);

  const start = useCallback(async () => {
    setError(null);
    setState('requesting_permission');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      setHasPermission(true);
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];
      durationRef.current = 0;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setDuration(durationRef.current);
        setState('recorded');
        if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
        if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      };

      recorder.start(100);
      setState('recording');
      setDuration(0);

      timerRef.current = setInterval(() => {
        durationRef.current += 0.1;
        const rounded = Math.floor(durationRef.current);
        setDuration(rounded);
        if (maxDuration && rounded >= maxDuration) {
          recorderRef.current?.stop();
        }
      }, 100);
    } catch (err) {
      setHasPermission(false);
      setState('idle');
      setError(err instanceof DOMException && err.name === 'NotAllowedError'
        ? 'Microphone permission denied'
        : 'Could not access microphone');
    }
  }, []);

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }, []);

  const reset = useCallback(() => {
    cleanup();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setDuration(0);
    setError(null);
    setState('idle');
  }, [cleanup, audioUrl]);

  return {
    state,
    audioUrl,
    audioBlob,
    duration,
    error,
    hasPermission,
    isRecording: state === 'recording',
    isRecorded: state === 'recorded',
    formattedDuration: formatDuration(duration),
    start,
    stop,
    reset,
  };
}
