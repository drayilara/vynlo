'use client';

import { useState, useCallback, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Icon } from './Icon';

const ZOOM_STEPS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75];

interface ImagePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string | null;
  title?: string;
  /** Optional footer actions rendered below the image (e.g., "Use this actor" button) */
  actions?: ReactNode;
}

export function ImagePreviewModal({ open, onOpenChange, src, title = 'Preview', actions }: ImagePreviewModalProps) {
  const [zoomIdx, setZoomIdx] = useState(0);

  const zoomLevel = ZOOM_STEPS[zoomIdx];
  const zoomIn = useCallback(() => setZoomIdx(i => Math.min(i + 1, ZOOM_STEPS.length - 1)), []);
  const zoomOut = useCallback(() => setZoomIdx(i => Math.max(i - 1, 0)), []);
  const handleClose = useCallback(() => { onOpenChange(false); setZoomIdx(0); }, [onOpenChange]);

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) handleClose(); else onOpenChange(true); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="actor-preview__overlay" />
        <Dialog.Content className="actor-preview__content">
          <VisuallyHidden><Dialog.Title>{title}</Dialog.Title></VisuallyHidden>

          <div className="actor-preview__topbar">
            <span className="actor-preview__name">{title}</span>
            <div className="actor-preview__zoom-controls">
              <button type="button" className="actor-preview__zoom-btn" onClick={zoomOut} disabled={zoomIdx === 0} title="Zoom out">
                <Icon name="remove" />
              </button>
              <span className="actor-preview__zoom-level">{Math.round(zoomLevel * 100)}%</span>
              <button type="button" className="actor-preview__zoom-btn" onClick={zoomIn} disabled={zoomIdx === ZOOM_STEPS.length - 1} title="Zoom in">
                <Icon name="add" />
              </button>
            </div>
            <Dialog.Close className="actor-preview__close-btn" aria-label="Close">
              <Icon name="close" />
            </Dialog.Close>
          </div>

          <div
            className="actor-preview__stage"
            data-zoomed={zoomLevel > 1 || undefined}
            onClick={() => { if (zoomLevel < ZOOM_STEPS[ZOOM_STEPS.length - 1]) zoomIn(); else setZoomIdx(0); }}
          >
            {src && (
              <img
                src={src}
                alt={title}
                draggable={false}
                style={zoomLevel > 1 ? { maxWidth: 'none', maxHeight: 'none', width: `${zoomLevel * 100}%` } : undefined}
              />
            )}
          </div>

          {actions && (
            <div className="actor-preview__bottombar">
              {actions}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
