'use client'

import { Modal, ModalTitle } from '../ui/Modal'
import { Icon } from '../ui/Icon'

interface FreeCreditsExhaustedModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceId?: string | null
}

export function FreeCreditsExhaustedModal({ open, onOpenChange, workspaceId }: FreeCreditsExhaustedModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} width={400}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', padding: '8px 0' }}>
        <Icon name="credits" size={32} style={{ color: 'var(--muted)' }} />
        <ModalTitle className="vc-modal__title">You&apos;ve used your free credits</ModalTitle>
        <p className="vc-modal__subtitle" style={{ margin: 0 }}>
          Keep creating — get 50 more credits for $5, or pick a plan.
        </p>
      </div>
      <div className="vc-modal__footer" style={{ flexDirection: 'column', gap: 8 }}>
        <a
          href={workspaceId ? `/workspace/${workspaceId}/activate` : '#'}
          className="vc-modal__btn vc-modal__btn--primary"
          style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}
        >
          See options
        </a>
        <button
          type="button"
          className="vc-modal__btn vc-modal__btn--ghost"
          style={{ width: '100%' }}
          onClick={() => onOpenChange(false)}
        >
          Maybe later
        </button>
      </div>
    </Modal>
  )
}
