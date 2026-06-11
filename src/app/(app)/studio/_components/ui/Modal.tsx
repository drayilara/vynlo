'use client';

import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from './Icon';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  /** Max-width of the modal card. Default 420px. */
  width?: number;
  /** When true, overlay click and Escape won't close the modal, and the default X button is hidden. */
  preventDismiss?: boolean;
  /** Called when Escape is pressed while preventDismiss is active (dismissal itself stays blocked). */
  onEscapeKeyDown?: () => void;
  /**
   * Key handler on the dialog content. Note: React portal events bubble through
   * the React tree, so keydowns from NESTED portals (lightboxes, pickers rendered
   * by children) also arrive here — guard with a DOM containment check if needed.
   */
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}

/** Base modal shell — Radix Dialog with Vynlo design system styling. */
export function Modal({ open, onOpenChange, children, width = 420, preventDismiss, onEscapeKeyDown, onKeyDown }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="vc-modal__overlay" />
        <Dialog.Content
          className="vc-modal__content"
          onClick={e => e.stopPropagation()}
          onKeyDown={onKeyDown}
          style={{ maxWidth: width }}
          onInteractOutside={(e) => {
            if (preventDismiss) { e.preventDefault(); return; }
            // Opening the Crisp support widget must not dismiss the modal
            const target = e.target as HTMLElement | null;
            if (target?.closest?.('.crisp-client')) e.preventDefault();
          }}
          {...(preventDismiss && {
            onEscapeKeyDown: (e: KeyboardEvent) => {
              e.preventDefault();
              onEscapeKeyDown?.();
            },
          })}
        >
          {!preventDismiss && (
            <Dialog.Close className="vc-modal__close" aria-label="Close">
              <Icon name="close" />
            </Dialog.Close>
          )}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* Re-export parts for convenience */
export const ModalTitle = Dialog.Title;
export const ModalDescription = Dialog.Description;
