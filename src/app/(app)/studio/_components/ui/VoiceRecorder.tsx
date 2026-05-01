'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Icon } from './Icon';

interface VoiceRecorderProps {
  onRecorded: (url: string, duration: number) => void;
}

const MAX_DURATION = 60;

export function VoiceRecorder({ onRecorded }: VoiceRecorderProps) {
  const [state, setState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    mediaRef.current = null;
    chunksRef.current = [];
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 },
      });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        onRecorded(url, elapsed);
        cleanup();
        setState('idle');
        setElapsed(0);
      };

      recorder.start(250);
      setState('recording');
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed(prev => {
          if (prev + 1 >= MAX_DURATION) {
            mediaRef.current?.stop();
            return prev + 1;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setPermissionDenied(true);
    }
  }, [elapsed, onRecorded, cleanup]);

  const stopRecording = useCallback(() => {
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stop();
    }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (permissionDenied) {
    return (
      <div className="recorder recorder--error">
        <Icon name="mic_off" />
        <span>Microphone access denied. Check your browser settings.</span>
      </div>
    );
  }

  if (state === 'idle') {
    return (
      <button className="recorder" type="button" onClick={startRecording}>
        <div className="recorder__icon">
          <Icon name="mic" />
        </div>
        <div className="recorder__text">
          <span className="recorder__title">Tap to record</span>
          <span className="recorder__sub">Up to {MAX_DURATION}s</span>
        </div>
      </button>
    );
  }

  return (
    <div className="recorder recorder--active">
      <div className="recorder__pulse" />
      <div className="recorder__timer">
        <span className="recorder__elapsed">{fmt(elapsed)}</span>
        <span className="recorder__limit">/ {fmt(MAX_DURATION)}</span>
      </div>
      <div className="recorder__bar">
        <div className="recorder__bar-fill" style={{ width: `${(elapsed / MAX_DURATION) * 100}%` }} />
      </div>
      <button className="recorder__stop" type="button" onClick={stopRecording}>
        <Icon name="stop" />
        <span>Stop</span>
      </button>
    </div>
  );
}
