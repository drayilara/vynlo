'use client';

import { useState, useMemo } from 'react';
import { isModelAllowedForFreeTrial } from '@/lib/billing/entitlements';
import type { RemixState } from '@/app/(app)/studio/_lib/types';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';
import dynamic from 'next/dynamic';

const ActorPickerModal = dynamic(
  () => import('../modal/ActorPickerModal').then(m => ({ default: m.ActorPickerModal })),
  { ssr: false }
);
import { ImagePreviewModal } from '../ui/ImagePreviewModal';
import { getModelConfig, getModelDefaults, getModelsForCapability, resolveImageModel, DEFAULT_IMAGE_MODEL } from '@/app/(app)/studio/_lib/model-config';
import { FieldLabel } from '../ui/FieldLabel';
import { RichPicker } from '../ui/RichPicker';
import type { RichPickerOption } from '@/app/(app)/studio/_lib/types';
import { ControlRenderer } from '../ui/ControlRenderer';
import { FieldGroup } from '../ui/FieldGroup';
import { UploadZone } from '../ui/UploadZone';
import { UrlCandidatePicker } from '../ui/UrlCandidatePicker';
import { useUrlImport } from '@/app/(app)/studio/_lib/use-url-import';
import { PromptModal } from '../ui/PromptModal';
import { Icon } from '../ui/Icon';
import { getCreditRate, formatCreditLabel } from '@/app/(app)/studio/_lib/credit-config';

interface ImageRemixFormProps {
  state: RemixState;
  set: (patch: Partial<RemixState>) => void;
  freeTrialActive?: boolean;
  onLockedModelClick?: (modelId: string) => void;
}

/* Build rich picker options for image.edit models */
function buildPickerOptions(): RichPickerOption[] {
  const models = getModelsForCapability('image.edit');
  return models.map(m => {
    const parts = m.sub.split(' \u00B7 ');
    const { mode, rate, surcharge } = getCreditRate(m.id, 'image.edit');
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

export function ImageRemixForm({ state, set, freeTrialActive, onLockedModelClick }: ImageRemixFormProps) {
  const [expanded, setExpanded] = useState(false);

  const pickerOptions = useMemo(() => {
    if (!freeTrialActive) return PICKER_OPTIONS;
    return PICKER_OPTIONS.map(o => ({ ...o, locked: !isModelAllowedForFreeTrial(o.id) }));
  }, [freeTrialActive]);
  const [actorPickerOpen, setActorPickerOpen] = useState(false);
  const { systemActors, userActors, favoriteIds, toggleFavorite, uploadActor, deleteActor, renameActor } = useActors();
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const config = getModelConfig(resolveImageModel(state.model), 'image.edit');
  const maxChars = config?.prompt_limits?.max_chars;
  const charCount = state.prompt.length;
  const inputConfig = config?.inputs?.[0];
  const maxImages = inputConfig?.max ?? 8;
  const maxSizeMb = inputConfig?.max_size_mb ?? 30;
  const acceptTypes = inputConfig?.accept ?? ['image/jpeg', 'image/png', 'image/webp'];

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
      set({ model: 'auto', controls: getModelDefaults(DEFAULT_IMAGE_MODEL, 'image.edit') });
    } else {
      set({ model: modelId, controls: getModelDefaults(modelId, 'image.edit') });
    }
  };

  const handleControlChange = (key: string, value: string | number | boolean) => {
    set({ controls: { ...state.controls, [key]: value } });
  };

  const sources = state.sources ?? [];
  const canAddMore = sources.length < maxImages;

  const addSource = (src: string) => {
    if (sources.length < maxImages) {
      set({ sources: [...sources, src] });
    }
  };

  const removeSource = (index: number) => {
    set({ sources: sources.filter((_, i) => i !== index) });
  };

  const urlImport = useUrlImport({
    maxSizeBytes: maxSizeMb * 1024 * 1024,
    onResult: r => addSource(r.url),
  });
  const acceptStr = acceptTypes.map(t => t.split('/')[1]?.toUpperCase()).join(', ');

  return (
    <>
      {/* Source images */}
      <div className="field">
        <FieldLabel hint={`${sources.length} / ${maxImages}`}>
          Reference images
        </FieldLabel>

        {/* Attached images grid */}
        {sources.length > 0 && (
          <div className="remix-thumbs">
            {sources.map((src, i) => (
              <div key={`${src}-${i}`} className="remix-thumb" onClick={() => setPreviewSrc(src)}>
                <img src={src} alt="" />
                <span className="remix-thumb__zoom">
                  <Icon name="open_in_full" size={14} />
                </span>
                <button
                  type="button"
                  className="remix-thumb__remove"
                  onClick={(e) => { e.stopPropagation(); removeSource(i); }}
                  aria-label="Remove image"
                >
                  <Icon name="close" />
                </button>
              </div>
            ))}
          </div>
        )}

        <ImagePreviewModal
          open={!!previewSrc}
          onOpenChange={(open) => { if (!open) setPreviewSrc(null); }}
          src={previewSrc}
        />

        <UrlCandidatePicker {...urlImport.picker} />

        {/* Upload zone for adding more */}
        {canAddMore && (
          <UploadZone
            label={sources.length === 0 ? 'Drop an image to remix' : 'Add another image'}
            sub={<>{acceptStr} up to {maxSizeMb}MB &middot; <span className="upload__link">browse</span> or drag from assets</>}
            slotId="remix.source"
            onAsset={(a) => addSource(a.src)}
            onBrowseActors={() => setActorPickerOpen(true)}
            onUrl={urlImport.importUrl}
            urlResolving={urlImport.resolving}
          />
        )}
      </div>

      {/* Prompt */}
      <div className="field">
        <FieldLabel required hint={charHint} hintColor={charColor}>Prompt</FieldLabel>
        <div className="prompt-wrap">
          <textarea
            className="textarea"
            value={state.prompt}
            onChange={e => set({ prompt: e.target.value })}
            maxLength={maxChars}
            placeholder="Make the model hold my product in a ..."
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
        onSelect={(actor) => addSource(actor.image_url)}
      />
    </>
  );
}
