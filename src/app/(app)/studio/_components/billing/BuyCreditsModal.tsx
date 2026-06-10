'use client'

import { useState, useMemo, useEffect } from 'react'
import { Modal, ModalTitle } from '../ui/Modal'
import { Icon } from '../ui/Icon'
import { motion } from 'framer-motion'
import { PACKS, getPackName } from '@/lib/billing/plans'
import { useBillingState } from '@/lib/billing/use-billing-state'
import { useAuth } from '@/lib/auth/AuthProvider'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'
import { toast } from 'sonner'
import { DiscreteSlider } from '../ui/DiscreteSlider'

// ─── Pack stops (slider positions) ─────────────────────────

const PACK_STOPS = [
  { name: 'Mini',    credits: 100,  price: 12,  rate: 12,   nudge: 'Add $9 more for Starter Pack — get 80 extra credits' },
  { name: 'Starter', credits: 180,  price: 21,  rate: 11.7, nudge: 'Add $23 more for Growth Pack — get 220 extra credits' },
  { name: 'Growth',  credits: 400,  price: 44,  rate: 11,   nudge: 'Add $88 more for Scale Pack — get 800 extra credits' },
  { name: 'Scale',   credits: 1200, price: 132, rate: 11,   nudge: 'Add $120 more for Mega Pack — double your credits' },
  { name: 'Mega',    credits: 2400, price: 252, rate: 10.5, nudge: null },
] as const

// ─── Props ─────────────────────────────────────────────────

interface BuyCreditsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  context: 'standalone' | 'insufficient_credits'
  shortfall?: number
  workspaceId?: string | null
  billingStatus?: 'active' | 'canceled' | 'past_due'
  accessUntil?: string
}

export function BuyCreditsModal({ open, onOpenChange, context, shortfall, workspaceId, billingStatus, accessUntil }: BuyCreditsModalProps) {
  const { balance: available, isLoading: walletLoading } = useBillingState(workspaceId ?? null)
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)

  const defaultStop = useMemo(() => {
    if (!shortfall) return 0
    const idx = PACK_STOPS.findIndex(s => s.credits >= shortfall)
    return idx >= 0 ? idx : PACK_STOPS.length - 1
  }, [shortfall])

  const [stopIndex, setStopIndex] = useState(defaultStop)

  useEffect(() => { setStopIndex(defaultStop) }, [defaultStop])
  useEffect(() => { if (!open) { setLoading(false); setPortalLoading(false) } }, [open])

  const stop = PACK_STOPS[stopIndex]

  const productId = PACKS.find(p => !p.trial && p.credits === stop.credits)?.productId

  async function handleManagePayment() {
    setPortalLoading(true)
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      if (!res.ok) {
        toast.error('Could not open billing portal. Please try again.')
        return
      }
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setPortalLoading(false)
    }
  }

  async function handleBuy() {
    if (!productId) return
    // Meta Pixel: browser InitiateCheckout sharing one event_id with the server CAPI event.
    if (user?.email) identifyUser(user.email, user.id)
    const eventId = crypto.randomUUID()
    trackMeta('InitiateCheckout', { content_name: getPackName(productId) ?? productId, value: stop.price, currency: 'USD' }, eventId)

    setLoading(true)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, workspaceId, eventId }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Something went wrong. Please try again.')
        return
      }
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      toast.error('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} width={440}>
      <div className="vc-modal__scroll">
        <ModalTitle className="vc-modal__title">
          {context === 'insufficient_credits' ? 'Not enough credits' : 'Buy credits'}
        </ModalTitle>

        <div className="vc-modal__balance">
          <span>Current balance</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Icon name="credits" size={14} />
            {walletLoading ? '—' : available.toLocaleString()} credits
          </span>
        </div>

        {billingStatus === 'past_due' && (
          <div className="vc-modal__banner vc-modal__banner--warning">
            Your payment method needs updating. Please resolve your payment issue before purchasing credits.{' '}
            <button
              type="button"
              className="vc-modal__banner-link"
              onClick={handleManagePayment}
              disabled={portalLoading}
            >
              {portalLoading ? 'Opening…' : 'Manage payment'} <span className="material-symbols-outlined">open_in_new</span>
            </button>
          </div>
        )}

        {billingStatus === 'canceled' && accessUntil && (
          <div className="vc-modal__banner vc-modal__banner--info">
            Your subscription ends on {new Date(accessUntil).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. Credits purchased now will not be usable after this date unless you resubscribe.
          </div>
        )}

        {context === 'insufficient_credits' && shortfall ? (
          <p className="vc-modal__subtitle">
            You need {shortfall} more credits for this generation.
          </p>
        ) : null}

        <div className="vc-modal__body">
          {/* Pack slider */}
          <DiscreteSlider
            labels={PACK_STOPS.map(s => s.name)}
            value={stopIndex}
            onChange={setStopIndex}
            disabled={loading}
          />

          {/* Key-value details */}
          <motion.div
            key={stopIndex}
            className="buy-credits__details"
            initial={{ opacity: 0.6, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="buy-credits__row">
              <span>Credits</span>
              <span className="buy-credits__row-value">{stop.credits.toLocaleString()}</span>
            </div>
            <div className="buy-credits__row">
              <span>Price</span>
              <span className="buy-credits__row-value buy-credits__row-value--green">${stop.price}</span>
            </div>
            <div className="buy-credits__row">
              <span>Per credit</span>
              <span className="buy-credits__row-value">{stop.rate.toFixed(1)}&#162;</span>
            </div>
            <div className="buy-credits__row">
              <span>~Videos</span>
              <span className="buy-credits__row-value">{Math.floor(stop.credits / 16)}</span>
            </div>
            <div className="buy-credits__row">
              <span>~Images</span>
              <span className="buy-credits__row-value">{Math.floor(stop.credits / 2)}</span>
            </div>
          </motion.div>

          {/* Nudge */}
          {stop.nudge && (
            <div className="buy-credits__nudge">
              <span className="material-symbols-outlined buy-credits__nudge-icon">trending_up</span>
              <span>{stop.nudge}</span>
            </div>
          )}
        </div>
      </div>

      <div className="vc-modal__footer">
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
          disabled={!productId || loading || billingStatus === 'past_due'}
          onClick={handleBuy}
        >
          {loading ? 'Processing…' : `Buy ${stop.credits.toLocaleString()} credits for $${stop.price}`}
        </button>
      </div>
    </Modal>
  )
}
