'use client';

import { useState, useMemo } from 'react';
import { isModelAllowedForFreeTrial } from '@/lib/billing/entitlements';
import type { ImageCreateState } from '@/app/(app)/studio/_lib/types';
import { getModelConfig, getModelDefaults, getModelsForCapability, resolveImageModel, DEFAULT_IMAGE_MODEL } from '@/app/(app)/studio/_lib/model-config';
import { FieldLabel } from '../ui/FieldLabel';
import { RichPicker } from '../ui/RichPicker';
import type { RichPickerOption } from '@/app/(app)/studio/_lib/types';
import { ControlRenderer } from '../ui/ControlRenderer';
import { FieldGroup } from '../ui/FieldGroup';
import { PromptModal } from '../ui/PromptModal';
import { Icon } from '../ui/Icon';
import { getCreditRate, formatCreditLabel } from '@/app/(app)/studio/_lib/credit-config';

interface ImageCreateFormProps {
  state: ImageCreateState;
  set: (patch: Partial<ImageCreateState>) => void;
  freeTrialActive?: boolean;
  onLockedModelClick?: (modelId: string) => void;
}

/* Build rich picker options from model defs */
function buildPickerOptions(): RichPickerOption[] {
  const models = getModelsForCapability('image.create');
  return models.map(m => {
    const parts = m.sub.split(' \u00B7 ');
    const { mode, rate, surcharge } = getCreditRate(m.id, 'image.create');
    return {
      id: m.id,
      name: m.display_name,
      provider: parts[0] ?? '',
      descriptor: parts[1] ?? '',
      credits: formatCreditLabel(mode, rate, surcharge),
    };
  });
}

const PICKER_OPTIONS = buildPickerOptions();

export function ImageCreateForm({ state, set, freeTrialActive, onLockedModelClick }: ImageCreateFormProps) {
  const [expanded, setExpanded] = useState(false);

  const pickerOptions = useMemo(() => {
    if (!freeTrialActive) return PICKER_OPTIONS;
    return PICKER_OPTIONS.map(o => ({ ...o, locked: !isModelAllowedForFreeTrial(o.id) }));
  }, [freeTrialActive]);

  const config = getModelConfig(resolveImageModel(state.model), 'image.create');
  const maxChars = config?.prompt_limits?.max_chars;
  const charCount = state.prompt.length;

  const charHint = maxChars
    ? `${charCount.toLocaleString()} / ${maxChars.toLocaleString()}`
    : undefined;
  const charColor = maxChars && charCount / maxChars > 0.95
    ? 'var(--error)'
    : maxChars && charCount / maxChars > 0.8
      ? 'var(--warning-400)'
      : undefined;

  const handleModelChange = (modelId: string) => {
    if (modelId === 'auto') {
      set({ model: 'auto', controls: getModelDefaults(DEFAULT_IMAGE_MODEL, 'image.create') });
    } else {
      set({ model: modelId, controls: getModelDefaults(modelId, 'image.create') });
    }
  };

  const handleControlChange = (key: string, value: string | number | boolean) => {
    set({ controls: { ...state.controls, [key]: value } });
  };

  return (
    <>
      {/* Prompt */}
      <div className="field">
        <FieldLabel required hint={charHint} hintColor={charColor}>Prompt</FieldLabel>
        <div className="prompt-wrap">
          <textarea
            className="textarea"
            value={state.prompt}
            onChange={e => set({ prompt: e.target.value })}
            maxLength={maxChars}
            placeholder="Woman holding a sage-green supplement bottle, golden hour backlight, shot on iPhone, grainy..."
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

      {/* Model — Rich Picker with Auto */}
      <div className="field">
        <FieldLabel>Model</FieldLabel>
        <RichPicker
          value={state.model}
          onChange={handleModelChange}
          options={pickerOptions}
          onLockedSelect={onLockedModelClick}
          autoOption={{
            label: 'Auto',
            description: 'We choose the best model for your prompt',
            creditRange: '10–20',
            badge: 'Recommended',
          }}
        />
      </div>

      {/* Dynamic controls from config */}
      {config && Object.keys(config.controls).length > 0 && (
        <FieldGroup label="Settings">
          {Object.entries(config.controls).map(([key, control]) => (
            <ControlRenderer
              key={key}
              name={key}
              control={control}
              value={state.controls[key] ?? control.default}
              onChange={v => handleControlChange(key, v)}
            />
          ))}
        </FieldGroup>
      )}
    </>
  );
}

