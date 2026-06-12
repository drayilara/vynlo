'use client';

import { useState, useCallback, useMemo } from 'react';
import type { LipSyncState, LipSyncModel, AudioConfig } from '@/app/(app)/studio/_lib/types';
import { useAudioPlayer } from '@/app/(app)/studio/_lib/use-audio-player';
import {
  MODELS_LIPSYNC,
  LIPSYNC_RATIOS,
  LIPSYNC_QUALITY,
  HEYGEN_RATIOS,
  HEYGEN_RESOLUTIONS,
} from '@/app/(app)/studio/_lib/data';
import { getCreditRate, formatCreditLabel } from '@/app/(app)/studio/_lib/credit-config';
import { isModelAllowedForFreeTrial } from '@/lib/billing/entitlements';
import { MODEL_RULES } from '@/app/(app)/studio/_lib/validation';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';
import { FieldLabel } from '../ui/FieldLabel';
import { UploadZone } from '../ui/UploadZone';
import { FieldGroup } from '../ui/FieldGroup';
import { UrlCandidatePicker } from '../ui/UrlCandidatePicker';
import { useUrlImport } from '@/app/(app)/studio/_lib/use-url-import';
import { RichPicker } from '../ui/RichPicker';
import dynamic from 'next/dynamic';

const ActorPickerModal = dynamic(
  () => import('../modal/ActorPickerModal').then(m => ({ default: m.ActorPickerModal })),
  { ssr: false }
);
import { RatioDropdown } from '../ui/ControlRenderer';
import { PromptModal } from '../ui/PromptModal';
import { Icon } from '../ui/Icon';
import { ToggleRow } from '../ui/ToggleRow';
import { AudioConfigModal } from './AudioConfigModal';

const MODEL_OPTIONS: Record<string, { ratios: { value: string }[]; resolutions: { value: string }[] }> = {
  seedance2:      { ratios: LIPSYNC_RATIOS, resolutions: LIPSYNC_QUALITY },
  heygen:         { ratios: HEYGEN_RATIOS,  resolutions: HEYGEN_RESOLUTIONS },
};

const FALLBACK_MAX_CHARS = 20_000;

const HEYGEN_AUDIO_OVERRIDES = {
  maxSizeBytes: 50 * 1024 * 1024,
  maxSizeDisplay: '50 MB',
  allowedFormatsLabel: 'WAV, MP3',
} as const;

interface VideoLipSyncFormProps {
  state: LipSyncState;
  set: (patch: Partial<LipSyncState>) => void;
  isFirstVideo?: boolean;
  freeTrialActive?: boolean;
  onLockedModelClick?: (modelId: string) => void;
}

const MODE_ICONS: Record<string, string> = {
  tts: 'text_to_speech',
  upload: 'upload_file',
  record: 'mic',
  voice_changer: 'swap_horiz',
};

const MODE_LABELS: Record<string, string> = {
  tts: 'Text to speech',
  upload: 'Uploaded audio',
  record: 'Recorded audio',
  voice_changer: 'Voice changed',
};

function downloadAudio(url: string, mode: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = `vynlo-${mode}-audio.mp3`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function VideoLipSyncForm({ state, set, isFirstVideo, freeTrialActive, onLockedModelClick }: VideoLipSyncFormProps) {
  // Override picker credit labels when first-video pricing applies;
  // mark models locked for free-kind trials
  const lipSyncModelOptions = useMemo(() => {
    let opts = MODELS_LIPSYNC;
    if (isFirstVideo) {
      opts = opts.map(o => {
        const { mode, rate, surcharge } = getCreditRate(o.id, 'lipsync', { firstVideo: true });
        return { ...o, credits: formatCreditLabel(mode, rate, surcharge) };
      });
    }
    if (freeTrialActive) {
      opts = opts.map(o => ({ ...o, locked: !isModelAllowedForFreeTrial(o.id) }));
    }
    return opts;
  }, [isFirstVideo, freeTrialActive]);

  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [actorPickerOpen, setActorPickerOpen] = useState(false);
  const [actorCoverUrl, setActorCoverUrl] = useState<string | null>(null);
  const { systemActors, userActors, favoriteIds, toggleFavorite, uploadActor, deleteActor, renameActor } = useActors();
  const audioPlayer = useAudioPlayer(state.audioConfig?.audioUrl ?? null, state.audioConfig?.duration);

  const handleAudioConfirm = useCallback((config: AudioConfig) => {
    set({ audioConfig: config });
  }, [set]);

  const urlImport = useUrlImport({
    onResult: r => { set({ actor: r.url }); setActorCoverUrl(null); },
  });

  const maxChars = MODEL_RULES[state.model || 'seedance2']?.prompt?.maxLength ?? FALLBACK_MAX_CHARS;
  const charCount = state.prompt.length;
  const charHint = `${charCount.toLocaleString()} / ${maxChars.toLocaleString()}`;
  const charColor = charCount / maxChars > 0.95
    ? 'var(--error)'
    : charCount / maxChars > 0.8
      ? 'var(--warning-400)'
      : undefined;

  return (
    <>
      {/* ── Actor image ── */}
      <div className="field">
        <FieldLabel required>Avatar</FieldLabel>
        <UploadZone
          image={actorCoverUrl || state.actor}
          onClear={() => { set({ actor: null }); setActorCoverUrl(null); }}
          slotId="ugc.actor"
          onAsset={(a) => { set({ actor: a.src }); setActorCoverUrl(null); }}
          label="Upload an avatar"
          contain
          onBrowseActors={() => setActorPickerOpen(true)}
          onUrl={urlImport.importUrl}
          urlResolving={urlImport.resolving}
        />
        <UrlCandidatePicker {...urlImport.picker} />
      </div>

      {/* ── Audio config (modal trigger) ── */}
      <div className="field">
        <FieldLabel required>Audio</FieldLabel>
        {state.audioConfig ? (
          <div className="audio-config-summary">
            <button
              className="audio-config-summary__play"
              type="button"
              onClick={audioPlayer.toggle}
              aria-label={audioPlayer.isPlaying ? 'Pause audio' : 'Play audio'}
            >
              <Icon name={audioPlayer.isPlaying ? 'pause' : 'play_arrow'} />
            </button>
            <div className="audio-config-summary__meta">
              <span className="audio-config-summary__mode">
                {MODE_LABELS[state.audioConfig.mode]}
              </span>
              <span className="audio-config-summary__detail">
                {state.audioConfig.voiceName || state.audioConfig.script?.slice(0, 40)}
              </span>
            </div>
            <span className="audio-config-summary__duration">
              {state.audioConfig.duration ? `${state.audioConfig.duration.toFixed(1)}s` : ''}
            </span>
            <button
              className="audio-config-summary__change"
              type="button"
              onClick={() => setAudioModalOpen(true)}
            >
              Change
            </button>
            {state.audioConfig.audioUrl && (
              <button
                className="audio-config-summary__download"
                type="button"
                onClick={() => downloadAudio(state.audioConfig!.audioUrl!, state.audioConfig!.mode)}
                aria-label="Download audio"
              >
                <Icon name="download" />
              </button>
            )}
            <button
              className="audio-config-summary__remove"
              type="button"
              onClick={() => { audioPlayer.reset(); set({ audioConfig: null }); }}
              aria-label="Remove audio"
            >
              <Icon name="close" />
            </button>
          </div>
        ) : (
          <button
            className="audio-trigger"
            type="button"
            onClick={() => setAudioModalOpen(true)}
          >
            <div className="audio-trigger__icon">
              <Icon name="graphic_eq" />
            </div>
            <div className="audio-trigger__text">
              <span className="audio-trigger__title">Add audio</span>
              <span className="audio-trigger__sub">Text to speech, upload, record, or voice changer</span>
            </div>
            <Icon name="chevron_right" />
          </button>
        )}
      </div>

      {/* ── Motion prompt ── */}
      <div className="field">
        <FieldLabel required={state.model === 'seedance2'} hint={state.model !== 'heygen' ? charHint : undefined} hintColor={charColor}>Motion prompt</FieldLabel>
        <div className="prompt-wrap">
          <textarea
            className="textarea"
            value={state.prompt}
            onChange={e => set({ prompt: e.target.value })}
            maxLength={maxChars}
            placeholder="The camera slowly pushes in as she talks to the camera, smiling warmly, golden hour light..."
          />
          <button
            type="button"
            className="prompt-expand-btn"
            onClick={() => setPromptExpanded(true)}
            title="Expand prompt editor"
          >
            <Icon name="open_in_full" />
          </button>
        </div>
      </div>

      {promptExpanded && (
        <PromptModal
          value={state.prompt}
          onChange={v => set({ prompt: v })}
          maxChars={maxChars}
          charCount={charCount}
          charHint={charHint}
          charColor={charColor}
          onClose={() => setPromptExpanded(false)}
        />
      )}

      {/* ── Model ── */}
      <div className="field">
        <FieldLabel>Model</FieldLabel>
        <RichPicker
          value={state.model}
          onChange={(v) => {
            const m = v as LipSyncModel;
            const opts = MODEL_OPTIONS[m];
            const patch: Partial<LipSyncState> = { model: m };
            if (opts) {
              if (!opts.ratios.some(r => r.value === state.aspectRatio)) {
                patch.aspectRatio = opts.ratios[0]?.value ?? '16:9';
              }
              if (!opts.resolutions.some(r => r.value === state.resolution)) {
                patch.resolution = opts.resolutions[0]?.value ?? '720p';
              }
            }
            set(patch);
          }}
          options={lipSyncModelOptions}
          onLockedSelect={onLockedModelClick}
        />
      </div>

      {/* ── Seedance 2.0 settings ── */}
      {state.model === 'seedance2' && (
        <FieldGroup label="Settings">
          <div className="field">
            <FieldLabel>Aspect ratio</FieldLabel>
            <RatioDropdown
              options={LIPSYNC_RATIOS}
              value={state.aspectRatio}
              onChange={(v) => set({ aspectRatio: v })}
              icon={false}
              grouped
            />
          </div>

          <div className="field">
            <FieldLabel>Quality</FieldLabel>
            <RatioDropdown
              options={LIPSYNC_QUALITY}
              value={state.resolution}
              onChange={(v) => set({ resolution: v })}
              icon={false}
            />
          </div>

          <div className="field">
            <ToggleRow
              label="Draft mode"
              description="Cheaper · standard quality"
              value={state.draftMode}
              onChange={(v) => set({ draftMode: v })}
            />
          </div>
        </FieldGroup>
      )}

      {/* ── HeyGen settings ── */}
      {state.model === 'heygen' && (
        <FieldGroup label="Settings">
          <div className="field">
            <FieldLabel>Aspect ratio</FieldLabel>
            <RatioDropdown
              options={HEYGEN_RATIOS}
              value={state.aspectRatio}
              onChange={(v) => set({ aspectRatio: v })}
              icon={false}
              grouped
            />
          </div>

          <div className="field">
            <FieldLabel>Resolution</FieldLabel>
            <RatioDropdown
              options={HEYGEN_RESOLUTIONS}
              value={state.resolution}
              onChange={(v) => set({ resolution: v })}
              icon={false}
            />
          </div>
        </FieldGroup>
      )}

      {/* Audio Config Modal */}
      <AudioConfigModal
        open={audioModalOpen}
        onOpenChange={setAudioModalOpen}
        onConfirm={handleAudioConfirm}
        initialMode={state.audioConfig?.mode}
        initialVoiceId={state.audioConfig?.voiceId}
        initialScript={state.audioConfig?.script}
        maxAudioDuration={state.model === 'heygen' ? 600 : state.model === 'omnihuman1.5' ? 35 : 15}
        {...(state.model === 'heygen' ? HEYGEN_AUDIO_OVERRIDES : undefined)}
      />

      <ActorPickerModal
        open={actorPickerOpen}
        onOpenChange={setActorPickerOpen}
        actors={systemActors}
        userActors={userActors}
        favoriteIds={favoriteIds}
        onToggleFavorite={toggleFavorite}
        onUploadActor={uploadActor}
        onDeleteActor={deleteActor}
        onRenameActor={renameActor}
        onSelect={(actor) => { set({ actor: actor.image_url }); setActorCoverUrl(actor.cover_url || null); }}
      />
    </>
  );
}
