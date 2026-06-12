'use client';

import { useState, useEffect, useMemo } from 'react';
import type { VideoCreateState, VideoModel } from '@/app/(app)/studio/_lib/types';
import {
  VIDEO_MODEL_OPTIONS,
  VIDEO_QUALITY,
} from '@/app/(app)/studio/_lib/data';
import { getCreditRate, formatCreditLabel } from '@/app/(app)/studio/_lib/credit-config';
import { isModelAllowedForFreeTrial } from '@/lib/billing/entitlements';
import { getModelCaps, clampToModel } from '@/app/(app)/studio/_lib/video-utils';
import { MODEL_RULES } from '@/app/(app)/studio/_lib/validation';
import { toast } from 'sonner';
import { FieldLabel } from '../ui/FieldLabel';
import { RichPicker } from '../ui/RichPicker';
import { RatioDropdown } from '../ui/ControlRenderer';
import { Segmented } from '../ui/Segmented';
import { FieldGroup } from '../ui/FieldGroup';
import { ToggleRow } from '../ui/ToggleRow';
import { PromptModal } from '../ui/PromptModal';
import { Icon } from '../ui/Icon';
import { VideoImageUploader } from './VideoImageUploader';

interface VideoCreateFormProps {
  state: VideoCreateState;
  set: (patch: Partial<VideoCreateState>) => void;
  isFirstVideo?: boolean;
  freeTrialActive?: boolean;
  onLockedModelClick?: (modelId: string) => void;
}

export function VideoCreateForm({ state, set, isFirstVideo, freeTrialActive, onLockedModelClick }: VideoCreateFormProps) {
  const caps = getModelCaps(state.model);

  // Override picker credit labels when first-video pricing applies;
  // mark models locked for free-kind trials
  const modelOptions = useMemo(() => {
    let opts = VIDEO_MODEL_OPTIONS;
    if (isFirstVideo) {
      opts = opts.map(o => {
        const { mode, rate, surcharge } = getCreditRate(o.id, 'video', { firstVideo: true });
        return { ...o, credits: formatCreditLabel(mode, rate, surcharge) };
      });
    }
    if (freeTrialActive) {
      opts = opts.map(o => ({ ...o, locked: !isModelAllowedForFreeTrial(o.id) }));
    }
    return opts;
  }, [isFirstVideo, freeTrialActive]);
  const [expanded, setExpanded] = useState(false);

  // Clamp values when model changes — runs as effect, not during render
  useEffect(() => {
    const patch = clampToModel(state);
    if (patch) {
      set(patch);
      if (patch.imageMode === 'refs') {
        toast.info('This model only supports reference images — switched from first & last frame');
      }
    }
  }, [state.model]); // eslint-disable-line react-hooks/exhaustive-deps

  const maxChars = MODEL_RULES[state.model || 'seedance2']?.prompt?.maxLength;
  const charCount = state.prompt.length;
  const charHint = maxChars
    ? `${charCount.toLocaleString()} / ${maxChars.toLocaleString()}`
    : undefined;
  const charColor = maxChars && charCount / maxChars > 0.95
    ? 'var(--error)'
    : maxChars && charCount / maxChars > 0.8
      ? 'var(--warning-400)'
      : undefined;

  const qualityOptions = VIDEO_QUALITY
    .filter(q => !caps.qualityDisabled.includes(q.id))
    .filter(q => !state.draftMode || !caps.draftQualityDisabled.includes(q.id))
    .map(q => ({ value: q.id, label: caps.qualityLabels?.[q.id] ?? q.label! }));

  return (
    <>
      {/* Field 1: Images */}
      <div className="field">
        <FieldLabel hint="Optional">Images</FieldLabel>
        <VideoImageUploader
          images={state.images}
          imageMode={state.imageMode}
          model={state.model}
          onChange={(patch) => set(patch)}
        />
      </div>

      {/* Field 2: Prompt */}
      <div className="field">
        <FieldLabel required hint={charHint} hintColor={charColor}>Prompt</FieldLabel>
        <div className="prompt-wrap">
          <textarea
            className="textarea"
            value={state.prompt}
            onChange={e => set({ prompt: e.target.value })}
            maxLength={maxChars}
            placeholder="Slow push on a matcha latte pouring into a glass cup, steam rising, morning light..."
          />
          <button
            type="button"
            className="prompt-expand-btn"
            onClick={() => setExpanded(true)}
            title="Expand prompt editor"
          >
            <Icon name="open_in_full" />
          </button>
        </div>
      </div>

      {expanded && (
        <PromptModal
          value={state.prompt}
          onChange={v => set({ prompt: v })}
          maxChars={maxChars}
          charCount={charCount}
          charHint={charHint}
          charColor={charColor}
          onClose={() => setExpanded(false)}
        />
      )}

      {/* Field 3: Model (Rich Picker — Pattern C) */}
      <div className="field">
        <FieldLabel>Model</FieldLabel>
        <RichPicker
          value={state.model}
          onChange={(v) => set({ model: v as VideoModel })}
          options={modelOptions}
          onLockedSelect={onLockedModelClick}
        />
      </div>

      {/* Field 4+: secondary parameters */}
      <FieldGroup label="Settings">

      <div className="field">
        <FieldLabel>Aspect ratio</FieldLabel>
        <RatioDropdown
          options={caps.ratios.map(r => ({ value: r.id, label: r.id }))}
          value={state.aspectRatio}
          onChange={v => set({ aspectRatio: v })}
          grouped
        />
      </div>

      {/* Field 5: Duration pills */}
      <div className="field">
        <FieldLabel hint={caps.durationFixed ? 'Fixed for this model' : undefined}>Duration (in seconds)</FieldLabel>
        <Segmented
          options={caps.durations}
          value={String(state.duration)}
          onChange={v => set({ duration: Number(v) })}
          cols={4}
          disabled={caps.durationFixed}
        />
      </div>

      {/* Field 6: Quality / Resolution */}
      <div className="field">
        <FieldLabel>Quality</FieldLabel>
        <RatioDropdown
          options={qualityOptions}
          value={state.quality}
          onChange={v => set({ quality: v as VideoCreateState['quality'] })}
          icon={false}
        />
      </div>

      {/* Generate Audio toggle — Seedance and Kling */}
      {(state.model === 'seedance2' || state.model === 'kling3') && <div className="field">
        <ToggleRow
          label="Generate audio"
          description="AI-generated audio synced to video"
          value={state.generateAudio}
          onChange={(v) => set({ generateAudio: v })}
        />
      </div>}

      {/* Draft Mode toggle — Veo and Seedance only */}
      {caps.hasDraftMode && <div className="field">
        <ToggleRow
          label="Draft mode"
          description="Cheaper · standard quality"
          value={state.draftMode}
          onChange={(v) => set({ draftMode: v })}
        />
      </div>}

      </FieldGroup>
    </>
  );
}
