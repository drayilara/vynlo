'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Modal, ModalTitle } from '../ui/Modal'
import { Icon } from '../ui/Icon'
import { PACKS } from '@/lib/billing/plans'
import { useAuth } from '@/lib/auth/AuthProvider'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'

const TRIAL_PACK = PACKS.find(p => p.trial)!

interface UnlockVideoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceId?: string | null
  /** Tertiary escape hatch — continue to the studio without paying. */
  onSkip?: () => void
}

/** The activation-flow paywall: shown to free-trial users at the video step. */
export function UnlockVideoModal({ open, onOpenChange, workspaceId, onSkip }: UnlockVideoModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)

  async function handleUnlock() {
    if (user?.email) identifyUser(user.email, user.id)
    const eventId = crypto.randomUUID()
    trackMeta('InitiateCheckout', { content_name: 'trial', value: TRIAL_PACK.price, currency: 'USD' }, eventId)

    setLoading(true)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: TRIAL_PACK.productId, workspaceId, eventId }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Something went wrong. Please try again.')
        return
      }
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      }
    } catch {
      toast.error('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} width={420}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', padding: '8px 0' }}>
        <Icon name="movie" size={32} style={{ color: 'var(--muted)' }} />
        <ModalTitle className="vc-modal__title">Your ad is ready to render</ModalTitle>
        <p className="vc-modal__subtitle" style={{ margin: 0 }}>
          Actor picked. Script written. Images generated. One step left — video isn&apos;t included in the free trial.
        </p>
      </div>
      <div className="vc-modal__footer" style={{ flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="vc-modal__btn vc-modal__btn--primary"
          style={{ width: '100%' }}
          disabled={loading}
          onClick={handleUnlock}
        >
          {loading ? 'Opening checkout…' : `Unlock for $${TRIAL_PACK.price} — ${TRIAL_PACK.credits} credits`}
        </button>
        <a
          href={workspaceId ? `/workspace/${workspaceId}/activate` : '#'}
          className="vc-modal__btn vc-modal__btn--ghost"
          style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}
        >
          or see plans from $45/mo
        </a>
        {onSkip && (
          <button
            type="button"
            className="vc-modal__btn--text"
            onClick={onSkip}
          >
            Skip for now — take me to the studio
          </button>
        )}
      </div>
    </Modal>
  )
}
