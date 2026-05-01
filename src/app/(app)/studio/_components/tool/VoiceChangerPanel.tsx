'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Icon } from '../ui/Icon';
import { AudioFileDisplay } from '../ui/AudioFileDisplay';
import { RecordingIndicator } from '../ui/RecordingIndicator';
import { RecordButton } from '../ui/RecordButton';
import { VoicePicker } from './VoicePicker';
import { useAudioPlayer } from '@/app/(app)/studio/_lib/use-audio-player';
import { useAudioRecorder } from '@/app/(app)/studio/_lib/use-audio-recorder';
import { useVoiceChanger } from '@/app/(app)/studio/_lib/use-voice-changer';
import { validateAudioFile, validateAudioDuration } from '@/app/(app)/studio/_lib/audio-validation';
import { AUDIO_ACCEPT_STRING } from '@/app/(app)/studio/_lib/audio-constants';

interface VoiceChangerPanelProps {
  onComplete: (audioUrl: string, duration?: number) => void;
  maxAudioDuration?: number;
}

type Step = 1 | 2 | 3;

export function VoiceChangerPanel({ onComplete, maxAudioDuration = 50 }: VoiceChangerPanelProps) {
  const [step, setStep] = useState<Step>(1);
  const [targetVoiceId, setTargetVoiceId] = useState<string | null>(null);
  const [sourceAudioUrl, setSourceAudioUrl] = useState<string | null>(null);
  const [sourceAudioName, setSourceAudioName] = useState<string | null>(null);
  const [sourceAudioDuration, setSourceAudioDuration] = useState(0);
  const [audioInputMode, setAudioInputMode] = useState<'upload' | 'record'>('upload');
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const originalPlayer = useAudioPlayer(sourceAudioUrl, sourceAudioDuration);
  const recorder = useAudioRecorder(maxAudioDuration);
  const voiceChanger = useVoiceChanger();
  const transformedPlayer = useAudioPlayer(voiceChanger.transformedUrl, sourceAudioDuration);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError(null);

    const fileResult = validateAudioFile(file);
    if (!fileResult.valid) { setError(fileResult.error); return; }

    const durResult = await validateAudioDuration(file, maxAudioDuration);
    if (!durResult.valid) { setError(durResult.error); return; }

    const url = URL.createObjectURL(file);
    setSourceAudioUrl(url);
    setSourceAudioName(file.name);
    setSourceAudioDuration(durResult.duration ?? 0);
  }, [maxAudioDuration]);

  const handleRecordingComplete = useCallback((url: string, duration: number) => {
    setSourceAudioUrl(url);
    setSourceAudioName('Recording');
    setSourceAudioDuration(duration);
  }, []);

  const clearSource = useCallback(() => {
    originalPlayer.reset();
    recorder.reset();
    setSourceAudioUrl(null);
    setSourceAudioName(null);
    setSourceAudioDuration(0);
  }, [originalPlayer, recorder]);

  // Auto-capture recording when it completes (only in record mode)
  useEffect(() => {
    if (audioInputMode === 'record' && recorder.isRecorded && recorder.audioUrl && !sourceAudioUrl) {
      handleRecordingComplete(recorder.audioUrl, recorder.duration);
    }
  }, [audioInputMode, recorder.isRecorded, recorder.audioUrl, recorder.duration, sourceAudioUrl, handleRecordingComplete]);

  // Clear source and reset recorder when switching input modes
  const switchInputMode = useCallback((mode: 'upload' | 'record') => {
    if (mode === audioInputMode) return;
    clearSource();
    setAudioInputMode(mode);
  }, [audioInputMode, clearSource]);

  const handleTransform = useCallback(async () => {
    if (!sourceAudioUrl || !targetVoiceId) return;
    await voiceChanger.transform(sourceAudioUrl, targetVoiceId);
    setStep(3);
  }, [sourceAudioUrl, targetVoiceId, voiceChanger]);

  const handleConfirm = useCallback(() => {
    if (voiceChanger.transformedUrl) {
      onComplete(voiceChanger.transformedUrl, sourceAudioDuration);
    }
  }, [voiceChanger.transformedUrl, sourceAudioDuration, onComplete]);

  const handleReset = useCallback(() => {
    originalPlayer.reset();
    transformedPlayer.reset();
    voiceChanger.reset();
    setStep(1);
    setTargetVoiceId(null);
    setSourceAudioUrl(null);
    setSourceAudioName(null);
    setSourceAudioDuration(0);
    setError(null);
  }, [originalPlayer, transformedPlayer, voiceChanger]);

  const playOriginal = useCallback(() => {
    transformedPlayer.pause();
    originalPlayer.toggle();
  }, [originalPlayer, transformedPlayer]);

  const playTransformed = useCallback(() => {
    originalPlayer.pause();
    transformedPlayer.toggle();
  }, [originalPlayer, transformedPlayer]);

  return (
    <div className="vc-panel">
      {/* Progress indicator */}
      <div className="vc-progress">
        {[1, 2, 3].map(s => (
          <div key={s} className="vc-progress__bar" data-active={s <= step} />
        ))}
      </div>

      {/* ── Step 1: Source audio ── */}
      {step === 1 && (
        <div className="vc-step" data-direction="left">
          <div className="vc-step__header">
            <span className="vc-step__title">Step 1: Add your audio</span>
            <span className="vc-step__sub">Upload or record the audio to transform</span>
          </div>

          <div className="vc-input-toggle">
            <button
              data-active={audioInputMode === 'upload'}
              type="button"
              onClick={() => switchInputMode('upload')}
            >
              <Icon name="upload_file" />
              <span>Upload</span>
            </button>
            <button
              data-active={audioInputMode === 'record'}
              type="button"
              onClick={() => switchInputMode('record')}
            >
              <Icon name="mic" />
              <span>Record</span>
            </button>
          </div>

          {audioInputMode === 'upload' ? (
            <div className="vc-source-area">
              {sourceAudioUrl ? (
                <AudioFileDisplay
                  icon="audio_file"
                  name={sourceAudioName || 'Audio'}
                  isPlaying={originalPlayer.isPlaying}
                  duration={originalPlayer.duration}
                  onPlayToggle={playOriginal}
                  onRemove={clearSource}
                />
              ) : (
                <button className="upload" type="button" onClick={() => fileInputRef.current?.click()}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={AUDIO_ACCEPT_STRING}
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />
                  <Icon name="upload_file" />
                  <span className="upload__t">Upload an audio file</span>
                  <span className="upload__sub">WAV, MP3, M4A &middot; up to 12 MB &middot; max {maxAudioDuration >= 60 ? `${Math.round(maxAudioDuration / 60)} min` : `${maxAudioDuration}s`}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="vc-source-area">
              {sourceAudioUrl ? (
                <AudioFileDisplay
                  icon="mic"
                  name={sourceAudioName || 'Recording'}
                  isPlaying={originalPlayer.isPlaying}
                  duration={originalPlayer.duration}
                  onPlayToggle={playOriginal}
                  onRemove={clearSource}
                />
              ) : recorder.isRecording ? (
                <RecordingIndicator
                  formattedDuration={recorder.formattedDuration}
                  maxDuration={maxAudioDuration}
                  onStop={recorder.stop}
                />
              ) : (
                <RecordButton
                  maxDuration={maxAudioDuration}
                  onStart={recorder.start}
                  error={recorder.error}
                />
              )}
            </div>
          )}

          {error && <p className="vc-error">{error}</p>}

          <div className="vc-step__footer">
            <button
              className="btn-secondary vc-next"
              type="button"
              disabled={!sourceAudioUrl}
              onClick={() => setStep(2)}
            >
              <span>Next</span>
              <Icon name="chevron_right" />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 2: Target voice ── */}
      {step === 2 && (
        <div className="vc-step" data-direction="right">
          <button className="vc-back" type="button" onClick={() => setStep(1)}>
            <Icon name="arrow_back" /> Back
          </button>

          <div className="vc-step__header">
            <span className="vc-step__title">Step 2: Select target voice</span>
            <span className="vc-step__sub">Choose the voice to transform to</span>
          </div>

          <VoicePicker value={targetVoiceId} onChange={(id) => setTargetVoiceId(id)} />

          <div className="vc-step__footer">
            <button
              className="btn-secondary vc-next"
              type="button"
              disabled={!targetVoiceId || voiceChanger.isTransforming}
              onClick={handleTransform}
            >
              {voiceChanger.isTransforming ? (
                <>
                  <span className="vc-spinner" />
                  <span>Changing...</span>
                </>
              ) : (
                <>
                  <Icon name="auto_fix" />
                  <span>Change voice</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Compare ── */}
      {step === 3 && voiceChanger.transformedUrl && (
        <div className="vc-step" data-direction="right">
          <button className="vc-back" type="button" onClick={() => setStep(2)}>
            <Icon name="arrow_back" /> Back
          </button>

          <div className="vc-step__header">
            <span className="vc-step__title">Step 3: Compare & confirm</span>
            <span className="vc-step__sub">Listen to both versions</span>
          </div>

          <div className="vc-compare">
            <button className="vc-compare__card" type="button" onClick={playOriginal}>
              <div className="vc-compare__icon" data-playing={originalPlayer.isPlaying}>
                <Icon name={originalPlayer.isPlaying ? 'pause' : 'play_arrow'} />
              </div>
              <span className="vc-compare__label">Original</span>
              <span className="vc-compare__time">{originalPlayer.formattedTime}</span>
            </button>
            <button className="vc-compare__card" type="button" onClick={playTransformed}>
              <div className="vc-compare__icon" data-playing={transformedPlayer.isPlaying}>
                <Icon name={transformedPlayer.isPlaying ? 'pause' : 'play_arrow'} />
              </div>
              <span className="vc-compare__label">Changed</span>
              <span className="vc-compare__time">{transformedPlayer.formattedTime}</span>
            </button>
          </div>

          <div className="vc-actions">
            <button className="vc-actions__secondary" type="button" onClick={handleReset}>
              <Icon name="refresh" />
              <span>Start over</span>
            </button>
            <button className="vc-actions__primary" type="button" onClick={handleConfirm}>
              <Icon name="check" />
              <span>Use changed voice</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
