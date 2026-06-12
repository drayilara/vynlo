'use client';

import { useState } from 'react';
import type { PageImageCandidate } from '@/app/(app)/studio/_lib/upload-media';
import { Modal, ModalTitle } from './Modal';
import { CandidateGrid } from './CandidateGrid';
import { ImagePreviewModal } from './ImagePreviewModal';

interface UrlCandidatePickerProps {
  open: boolean;
  /** Closing (Esc, X, overlay, Cancel) means the user abandoned the pick. */
  onOpenChange: (open: boolean) => void;
  /** Source page title, shown in the subtitle. */
  title?: string | null;
  candidates: PageImageCandidate[];
  /** The chosen candidate is being fetched/ingested. */
  importing?: boolean;
  onConfirm: (url: string) => void;
}

export function UrlCandidatePicker({ open, onOpenChange, title, candidates, importing, onConfirm }: UrlCandidatePickerProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [zoomTarget, setZoomTarget] = useState<PageImageCandidate | null>(null);

  // Reset per open/close cycle regardless of who closed the modal (user or hook)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setSelected(null);
      setZoomTarget(null);
    }
  }

  return (
    <>
      <Modal open={open} onOpenChange={onOpenChange} width={720}>
        <div className="vc-modal__scroll url-picker">
          <ModalTitle className="vc-modal__title">Pick your product photo</ModalTitle>
          <p className="vc-modal__subtitle">
            {title ? <>We found these on &ldquo;{title}&rdquo;.</> : 'We found these images on that page.'}
          </p>
          <CandidateGrid
            candidates={candidates}
            selectedUrl={selected}
            onSelect={setSelected}
            onZoom={setZoomTarget}
          />
        </div>
        <div className="vc-modal__footer">
          <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="vc-modal__btn vc-modal__btn--primary"
            disabled={!selected || importing}
            onClick={() => selected && onConfirm(selected)}
          >
            {importing ? 'Adding...' : 'Add image'}
          </button>
        </div>
      </Modal>

      <ImagePreviewModal
        open={!!zoomTarget}
        onOpenChange={(o) => { if (!o) setZoomTarget(null); }}
        src={zoomTarget?.url ?? null}
        title="Product photo"
        actions={
          <>
            <button type="button" className="actor-preview__back" onClick={() => setZoomTarget(null)}>
              Back
            </button>
            <button
              type="button"
              className="actor-preview__use"
              disabled={importing}
              onClick={() => {
                if (zoomTarget) {
                  setSelected(zoomTarget.url);
                  onConfirm(zoomTarget.url);
                }
                setZoomTarget(null);
              }}
            >
              Use this image
            </button>
          </>
        }
      />
    </>
  );
}
