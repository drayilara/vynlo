'use client';

import { Modal, ModalTitle, ModalDescription } from '../ui/Modal';
import { Icon } from '../ui/Icon';

interface DraftQualityMismatchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function DraftQualityMismatchModal({
  open,
  onOpenChange,
  onConfirm,
}: DraftQualityMismatchModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} width={440}>
      <div className="vc-modal__icon" style={{ color: 'var(--warning-400)' }}>
        <Icon name="warning" filled />
      </div>
      <ModalTitle className="vc-modal__title">
        1080p not available in draft mode
      </ModalTitle>
      <ModalDescription className="vc-modal__subtitle">
        Draft mode supports 480p and 720p only. We&apos;ll switch your quality to 720p for this generation.
      </ModalDescription>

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
          onClick={onConfirm}
        >
          Switch to 720p &amp; generate
        </button>
      </div>
    </Modal>
  );
}
