'use client';

import { useState, useEffect } from 'react';
import type { VideoCreateState, VideoModel } from '@/app/(app)/studio/_lib/types';
import {
  VIDEO_MODEL_OPTIONS,
  VIDEO_QUALITY,
} from '@/app/(app)/studio/_lib/data';
import { getModelCaps, clampToModel } from '@/app/(app)/studio/_lib/video-utils';
import { FieldLabel } from '../ui/FieldLabel';
import { RichPicker } from '../ui/RichPicker';
import { RatioDropdown } from '../ui/ControlRenderer';
import { Segmented } from '../ui/Segmented';
import { ToggleRow } from '../ui/ToggleRow';
import { PromptModal } from '../ui/PromptModal';
import { Icon } from '../ui/Icon';
import { VideoImageUploader } from './VideoImageUploader';

const MAX_CHARS = 20_000;

interface VideoCreateFormProps {
  state: VideoCreateState;
  set: (patch: Partial<VideoCreateState>) => void;
}

export function VideoCreateForm({ state, set }: VideoCreateFormProps) {
  const caps = getModelCaps(state.model);
  const [expanded, setExpanded] = useState(false);

  // Clamp values when model changes — runs as effect, not during render
  useEffect(() => {
    const patch = clampToModel(state);
    if (patch) set(patch);
  }, [state.model]); // eslint-disable-line react-hooks/exhaustive-deps

  const charCount = state.prompt.length;
  const charHint = `${charCount.toLocaleString()} / ${MAX_CHARS.toLocaleString()}`;
  const charColor = charCount / MAX_CHARS > 0.95
    ? '#FF5555'
    : charCount / MAX_CHARS > 0.8
      ? '#FFB800'
      : undefined;

  const qualityOptions = VIDEO_QUALITY
    .filter(q => !caps.qualityDisabled.includes(q.id))
    .filter(q => !state.draftMode || !caps.draftQualityDisabled.includes(q.id))
    .map(q => ({ value: q.id, label: q.label! }));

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
            maxLength={MAX_CHARS}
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
          maxChars={MAX_CHARS}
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
          options={VIDEO_MODEL_OPTIONS}
        />
      </div>

      {/* Field 4: Aspect Ratio (dropdown matching image studio) */}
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
    </>
  );
}
