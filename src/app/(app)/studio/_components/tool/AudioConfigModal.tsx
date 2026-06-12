'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { AudioMode, AudioConfig } from '@/app/(app)/studio/_lib/types';
import { useTTSPreview } from '@/app/(app)/studio/_lib/use-tts-preview';
import { useAudioPlayer } from '@/app/(app)/studio/_lib/use-audio-player';
import { useAudioRecorder } from '@/app/(app)/studio/_lib/use-audio-recorder';
import { validateAudioFile, validateAudioDuration } from '@/app/(app)/studio/_lib/audio-validation';
import { AUDIO_ACCEPT_STRING, AUDIO_RESTRICTIONS } from '@/app/(app)/studio/_lib/audio-constants';
import { Icon } from '../ui/Icon';
import { AudioFileDisplay } from '../ui/AudioFileDisplay';
import { RecordingIndicator } from '../ui/RecordingIndicator';
import { RecordButton } from '../ui/RecordButton';
import { VoicePicker, type VoicePickerHandle } from './VoicePicker';
import { VoiceChangerPanel } from './VoiceChangerPanel';

function downloadAudio(url: string, mode: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = `vynlo-${mode}-audio.mp3`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

interface AudioConfigModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (config: AudioConfig) => void;
  initialMode?: AudioMode;
  initialVoiceId?: string | null;
  initialScript?: string;
  maxAudioDuration?: number;
  minAudioDuration?: number;
  maxSizeBytes?: number;
  maxSizeDisplay?: string;
  allowedFormatsLabel?: string;
}

const TABS: { id: AudioMode; icon: string; label: string }[] = [
  { id: 'tts',            icon: 'text_to_speech',  label: 'Text to speech' },
  { id: 'upload',         icon: 'upload_file',     label: 'Upload' },
  { id: 'record',         icon: 'mic',             label: 'Record' },
  { id: 'voice_changer',  icon: 'swap_horiz',      label: 'Voice changer' },
];

export function AudioConfigModal({
  open,
  onOpenChange,
  onConfirm,
  initialMode = 'tts',
  initialVoiceId = null,
  initialScript = '',
  maxAudioDuration = 50,
  minAudioDuration = 0,
  maxSizeBytes,
  maxSizeDisplay,
  allowedFormatsLabel,
}: AudioConfigModalProps) {
  const [activeTab, setActiveTab] = useState<AudioMode>(initialMode);
  const [script, setScript] = useState(initialScript);
  const [voiceId, setVoiceId] = useState<string | null>(initialVoiceId);
  const [voiceName, setVoiceName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [uploadedDuration, setUploadedDuration] = useState(0);

  // Voice changer state
  const [voiceChangerAudioUrl, setVoiceChangerAudioUrl] = useState<string | null>(null);
  const [voiceChangerDuration, setVoiceChangerDuration] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const voicePickerRef = useRef<VoicePickerHandle>(null);

  // Hooks
  const tts = useTTSPreview();
  const uploadPlayer = useAudioPlayer(uploadedAudioUrl, uploadedDuration);
  const recorder = useAudioRecorder(maxAudioDuration);
  const recordPlayer = useAudioPlayer(recorder.audioUrl ?? null, recorder.duration);
  const vcPlayer = useAudioPlayer(voiceChangerAudioUrl, voiceChangerDuration);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setError(null);
    }
  }, [open]);

  // Reset TTS when script/voice changes
  useEffect(() => { tts.reset(); }, [script, voiceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerateTTS = useCallback(async () => {
    if (!script.trim() || !voiceId) return;
    setError(null);
    await tts.generatePreview(script.trim(), voiceId);
  }, [script, voiceId, tts]);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError(null);

    const fileResult = validateAudioFile(file, maxSizeBytes ? { maxSizeBytes } : undefined);
    if (!fileResult.valid) { setError(fileResult.error); return; }

    const durResult = await validateAudioDuration(file, maxAudioDuration, minAudioDuration);
    if (!durResult.valid) { setError(durResult.error); return; }

    const url = URL.createObjectURL(file);
    setUploadedFile(file);
    setUploadedAudioUrl(url);
    setUploadedDuration(durResult.duration ?? 0);
  }, [maxAudioDuration, minAudioDuration, maxSizeBytes]);

  const clearUpload = useCallback(() => {
    uploadPlayer.reset();
    if (uploadedAudioUrl) URL.revokeObjectURL(uploadedAudioUrl);
    setUploadedFile(null);
    setUploadedAudioUrl(null);
    setUploadedDuration(0);
  }, [uploadPlayer, uploadedAudioUrl]);

  const handleRecordingStop = useCallback(() => {
    recorder.stop();
  }, [recorder]);

  const handleVoiceChangerComplete = useCallback((url: string, duration?: number) => {
    setVoiceChangerAudioUrl(url);
    setVoiceChangerDuration(duration ?? 0);
  }, []);

  const canConfirm = (() => {
    switch (activeTab) {
      case 'tts': return !!tts.audioUrl && !!voiceId;
      case 'upload': return !!uploadedAudioUrl;
      case 'record': return recorder.isRecorded && !!recorder.audioUrl;
      case 'voice_changer': return !!voiceChangerAudioUrl;
    }
  })();

  const handleConfirm = useCallback(() => {
    let config: AudioConfig | null = null;
    switch (activeTab) {
      case 'tts':
        if (tts.audioUrl && voiceId) {
          config = {
            mode: 'tts',
            audioUrl: tts.audioUrl,
            voiceId,
            voiceName: voiceName ?? undefined,
            script: script.trim(),
            duration: tts.duration ?? undefined,
          };
        }
        break;
      case 'upload':
        if (uploadedAudioUrl) {
          config = {
            mode: 'upload',
            audioUrl: uploadedAudioUrl,
            voiceName: uploadedFile?.name,
            duration: uploadedDuration || undefined,
          };
        }
        break;
      case 'record':
        if (recorder.audioUrl) {
          config = {
            mode: 'record',
            audioUrl: recorder.audioUrl,
            voiceName: 'Recording',
            duration: recorder.duration || undefined,
          };
        }
        break;
      case 'voice_changer':
        if (voiceChangerAudioUrl) {
          config = {
            mode: 'voice_changer',
            audioUrl: voiceChangerAudioUrl,
            voiceName: 'Voice changed',
            duration: voiceChangerDuration || undefined,
          };
        }
        break;
    }

    if (config) {
      onConfirm(config);
      onOpenChange(false);
    }
  }, [activeTab, tts, voiceId, voiceName, script, uploadedAudioUrl, uploadedFile, uploadedDuration, recorder, voiceChangerAudioUrl, voiceChangerDuration, onConfirm, onOpenChange]);

  if (!open) return null;

  const showFooter = activeTab !== 'voice_changer' || !!voiceChangerAudioUrl;

  return createPortal(
    <div className="acm-overlay" onClick={() => onOpenChange(false)}>
      <div className="acm" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="acm__header">
          <span className="acm__title">Choose audio source</span>
          <button className="acm__close" type="button" onClick={() => onOpenChange(false)} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        {/* Tabs */}
        <div className="acm__tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              className="acm__tab"
              data-active={activeTab === t.id}
              type="button"
              onClick={() => { setActiveTab(t.id); setError(null); }}
            >
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="acm__body">
          {error && (
            <div className="acm__error">
              <Icon name="error" />
              <span>{error}</span>
            </div>
          )}

          {/* ── TTS Tab ── */}
          {activeTab === 'tts' && (
            <div className="acm__section">
              <p className="acm__desc">Generate speech from text using an AI voice.</p>

              <div className="field">
                <label className="acm__label">Voice</label>
                <VoicePicker ref={voicePickerRef} value={voiceId} onChange={(id, name) => { setVoiceId(id); setVoiceName(name ?? null); }} />
              </div>

              <div className="field">
                <label className="acm__label">Script</label>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder={"Hey, I just tried this new skincare routine and [excited] honestly, it's been a game changer. [sighs] I wish I'd found it sooner."}
                  maxLength={2000}
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                />
              </div>

              <div className="acm__tts-actions">
                {tts.audioUrl ? (
                  <div className="acm__tts-result">
                    <AudioFileDisplay
                      icon="text_to_speech"
                      name={voiceName ?? 'Generated voice'}
                      duration={tts.duration ?? undefined}
                      isPlaying={tts.isPlaying}
                      onPlayToggle={() => tts.isPlaying ? tts.stop() : tts.play()}
                      onDownload={() => downloadAudio(tts.audioUrl!, 'tts')}
                    />
                    <button className="acm__try-another" type="button" onClick={() => voicePickerRef.current?.open()}>
                      Try another voice
                    </button>
                  </div>
                ) : (
                  <button
                    className="acm__tts-btn acm__tts-btn--primary"
                    type="button"
                    disabled={!script.trim() || !voiceId || tts.isGenerating}
                    onClick={handleGenerateTTS}
                  >
                    {tts.isGenerating ? (
                      <>
                        <span className="vc-spinner" />
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <Icon name="text_to_speech" />
                        <span>Generate preview</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Upload Tab ── */}
          {activeTab === 'upload' && (
            <div className="acm__section">
              {uploadedFile ? (
                <AudioFileDisplay
                  icon="audio_file"
                  name={uploadedFile.name}
                  isPlaying={uploadPlayer.isPlaying}
                  duration={uploadPlayer.duration}
                  onPlayToggle={uploadPlayer.toggle}
                  onRemove={clearUpload}
                />
              ) : (
                <div className="acm__upload-zone">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={AUDIO_ACCEPT_STRING}
                    style={{ display: 'none' }}
                    onChange={handleFileUpload}
                  />
                  <Icon name="upload_file" />
                  <p className="acm__upload-title">Upload an audio file</p>
                  <p className="acm__upload-sub">
                    {allowedFormatsLabel || AUDIO_RESTRICTIONS.ALLOWED_EXTENSIONS.map(e => e.replace('.', '').toUpperCase()).join(', ')}
                    {' '}&middot; Max {maxSizeDisplay || AUDIO_RESTRICTIONS.MAX_SIZE_DISPLAY}
                    {' '}&middot; Up to {maxAudioDuration >= 60 ? `${Math.round(maxAudioDuration / 60)} min` : `${maxAudioDuration}s`}
                  </p>
                  <button className="btn-secondary acm__upload-btn" type="button" onClick={() => fileInputRef.current?.click()}>
                    Choose file
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Record Tab ── */}
          {activeTab === 'record' && (
            <div className="acm__section">
              {recorder.isRecorded && recorder.audioUrl ? (
                <AudioFileDisplay
                  icon="mic"
                  name="Recording complete"
                  duration={recorder.duration}
                  isPlaying={recordPlayer.isPlaying}
                  onPlayToggle={recordPlayer.toggle}
                  onRemove={() => { recordPlayer.reset(); recorder.reset(); }}
                />
              ) : recorder.isRecording ? (
                <RecordingIndicator
                  formattedDuration={recorder.formattedDuration}
                  maxDuration={maxAudioDuration}
                  onStop={handleRecordingStop}
                />
              ) : (
                <RecordButton
                  maxDuration={maxAudioDuration}
                  onStart={recorder.start}
                  error={recorder.error}
                  hasPermission={recorder.hasPermission}
                />
              )}
            </div>
          )}

          {/* ── Voice Changer Tab ── */}
          {activeTab === 'voice_changer' && (
            <div className="acm__section">
              {voiceChangerAudioUrl ? (
                <div className="acm__tts-result">
                  <AudioFileDisplay
                    icon="swap_horiz"
                    name="Voice transformed"
                    duration={vcPlayer.duration || voiceChangerDuration || undefined}
                    isPlaying={vcPlayer.isPlaying}
                    onPlayToggle={vcPlayer.toggle}
                    onDownload={() => downloadAudio(voiceChangerAudioUrl!, 'voice-changer')}
                    onRemove={() => { vcPlayer.reset(); setVoiceChangerAudioUrl(null); setVoiceChangerDuration(0); }}
                  />
                  <button className="acm__try-another" type="button" onClick={() => { vcPlayer.reset(); setVoiceChangerAudioUrl(null); setVoiceChangerDuration(0); }}>
                    Start over
                  </button>
                </div>
              ) : (
                <>
                  <p className="acm__desc">Transform your audio into a different voice using AI.</p>
                  <VoiceChangerPanel
                    onComplete={handleVoiceChangerComplete}
                    maxAudioDuration={maxAudioDuration}
                  />
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {showFooter && (
          <div className="acm__footer">
            <button
              className="acm__confirm"
              type="button"
              disabled={!canConfirm}
              onClick={handleConfirm}
            >
              <Icon name="check" />
              <span>Confirm</span>
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
