'use client';

import { useState } from 'react';
import { Modal, ModalTitle, ModalDescription } from '../ui/Modal';
import { Icon } from '../ui/Icon';
import type { RichPickerOption } from '@/app/(app)/studio/_lib/types';
import { LIPSYNC_MAX_AUDIO } from '@/app/(app)/studio/_lib/lipsync-constraints';

interface AudioModelMismatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentModelName: string;
  audioDuration: number;
  currentMaxDuration: number;
  compatibleModels: RichPickerOption[];
  onConfirm: (modelId: string) => void;
}

function formatDuration(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.round(seconds / 60);
    return `${mins} min`;
  }
  return `${Math.round(seconds)}s`;
}

export function AudioModelMismatchModal({
  open,
  onOpenChange,
  currentModelName,
  audioDuration,
  currentMaxDuration,
  compatibleModels,
  onConfirm,
}: AudioModelMismatchModalProps) {
  const [selected, setSelected] = useState<string>(compatibleModels[0]?.id ?? '');

  return (
    <Modal open={open} onOpenChange={onOpenChange} width={440}>
      <div className="vc-modal__icon" style={{ color: 'var(--warning-400)' }}>
        <Icon name="warning" filled />
      </div>
      <ModalTitle className="vc-modal__title">
        Audio too long for {currentModelName}
      </ModalTitle>
      <ModalDescription className="vc-modal__subtitle">
        Your audio is {formatDuration(audioDuration)} — {currentModelName} supports up to {formatDuration(currentMaxDuration)}. Switch to a compatible model to continue.
      </ModalDescription>

      <div className="mismatch-cards">
        {compatibleModels.map((model) => {
          const maxAudio = LIPSYNC_MAX_AUDIO[model.id];
          const isSelected = selected === model.id;
          return (
            <button
              key={model.id}
              type="button"
              className="mismatch-card"
              data-selected={isSelected}
              onClick={() => setSelected(model.id)}
            >
              <span className="mismatch-card__radio" />
              <div className="mismatch-card__info">
                <span className="mismatch-card__name">{model.name}</span>
                <span className="mismatch-card__meta">
                  {model.provider} · Up to {formatDuration(maxAudio)} · {model.credits}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="vc-modal__actions">
        <button
          type="button"
          className="vc-modal__btn vc-modal__btn--ghost"
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </button>
        <button
          type="button"
          className="vc-modal__btn vc-modal__btn--primary"
          disabled={!selected}
          onClick={() => onConfirm(selected)}
        >
          Switch &amp; generate
        </button>
      </div>
    </Modal>
  );
}
