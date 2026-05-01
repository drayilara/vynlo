'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useWorkspace } from '@/lib/workspace/WorkspaceProvider'
import { useBillingState } from '@/lib/billing/use-billing-state'
import { PLANS } from '@/lib/billing/plans'
import { BuyCreditsModal } from '@/app/(app)/studio/_components/billing/BuyCreditsModal'
import { Modal, ModalTitle } from '@/app/(app)/studio/_components/ui/Modal'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import capitalize from 'lodash.capitalize'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { workspaceId } = useWorkspace()
  const router = useRouter()
  const { state: billing, balance, mutate } = useBillingState(workspaceId)

  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false)
  const [cancelModalOpen, setCancelModalOpen] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [uncancelLoading, setUncancelLoading] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)

  // Workspace name — read/edit mode
  const [wsName, setWsName] = useState('')
  const [wsNameDraft, setWsNameDraft] = useState('')
  const [wsNameEditing, setWsNameEditing] = useState(false)
  const [wsNameSaving, setWsNameSaving] = useState(false)
  const wsNameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    const supabase = createClient()
    supabase.from('workspaces').select('workspace_name').eq('id', workspaceId).single()
      .then(({ data }) => {
        if (!cancelled && data?.workspace_name) setWsName(data.workspace_name)
      })
    return () => { cancelled = true }
  }, [workspaceId])

  const startEditingWsName = useCallback(() => {
    setWsNameDraft(wsName)
    setWsNameEditing(true)
    setTimeout(() => wsNameInputRef.current?.focus(), 0)
  }, [wsName])

  const cancelEditingWsName = useCallback(() => {
    setWsNameEditing(false)
    setWsNameDraft('')
  }, [])

  const saveWsName = useCallback(async () => {
    const trimmed = wsNameDraft.trim()
    if (!trimmed || trimmed === wsName) { cancelEditingWsName(); return }
    setWsNameSaving(true)
    try {
      const res = await fetch('/api/workspace/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, name: trimmed }),
      })
      if (!res.ok) { toast.error('Could not update workspace name.') }
      else { setWsName(trimmed); toast.success('Workspace name updated.') }
    } catch { toast.error('Network error.') }
    setWsNameSaving(false)
    setWsNameEditing(false)
  }, [wsNameDraft, wsName, workspaceId, cancelEditingWsName])

  const handleCopyEmail = useCallback(() => {
    if (user?.email) {
      navigator.clipboard.writeText(user.email)
      toast.success('Email copied to clipboard.')
    }
  }, [user?.email])

  const sub = billing && 'sub' in billing ? billing.sub : null
  const plan = sub ? PLANS.find(p => p.name === sub.plan) : null
  const price = plan ? plan[sub!.interval].price : null

  const handlePortal = useCallback(async () => {
    setPortalLoading(true)
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      if (!res.ok) { toast.error('Could not open billing portal.'); return }
      const data = await res.json()
      if (data.url) window.open(data.url, '_blank')
    } catch { toast.error('Network error.') }
    finally { setPortalLoading(false) }
  }, [workspaceId])

  const handleCancel = useCallback(async () => {
    setCancelLoading(true)
    try {
      const res = await fetch('/api/billing/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      if (!res.ok) { toast.error('Could not cancel subscription.'); return }
      toast.success('Subscription canceled. You\'ll keep access until the end of your billing period.')
      setCancelModalOpen(false)
      mutate()
    } catch { toast.error('Network error.') }
    finally { setCancelLoading(false) }
  }, [workspaceId, mutate])

  const handleUncancel = useCallback(async () => {
    setUncancelLoading(true)
    try {
      const res = await fetch('/api/billing/uncancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      if (!res.ok) { toast.error('Could not reactivate subscription.'); return }
      toast.success('Subscription reactivated.')
      mutate()
    } catch { toast.error('Network error.') }
    finally { setUncancelLoading(false) }
  }, [workspaceId, mutate])

  const handleSignOut = useCallback(async () => {
    await signOut()
    router.push('/')
  }, [signOut, router])

  return (
    <div className="settings">
      <div className="settings__title">Settings</div>

      {/* ── General ── */}
      <section className="settings__section">
        <div className="settings__heading">General</div>
        <div className="settings__rows">
          <div className="settings__row">
            <span>Name</span>
            <span className="settings__row-value">{user?.user_metadata?.full_name || '—'}</span>
          </div>
          <div className="settings__row">
            <span>Email</span>
            <span className="settings__row-value">
              {user?.email || '—'}
              {user?.email && (
                <button type="button" className="settings__icon-btn" onClick={handleCopyEmail} title="Copy email">
                  <span className="material-symbols-outlined" style={{ fontSize: 15 }}>content_copy</span>
                </button>
              )}
            </span>
          </div>
          <div className="settings__row">
            <span>Workspace</span>
            {wsNameEditing ? (
              <span className="settings__edit-group">
                <input
                  ref={wsNameInputRef}
                  type="text"
                  className="settings__edit-input"
                  value={wsNameDraft}
                  onChange={(e) => setWsNameDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveWsName(); if (e.key === 'Escape') cancelEditingWsName() }}
                  disabled={wsNameSaving}
                />
                <button type="button" className="settings__icon-btn settings__icon-btn--save" onClick={saveWsName} disabled={wsNameSaving} title="Save">
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                </button>
                <button type="button" className="settings__icon-btn" onClick={cancelEditingWsName} disabled={wsNameSaving} title="Cancel">
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                </button>
              </span>
            ) : (
              <span className="settings__row-value">
                {wsName || '—'}
                <button type="button" className="settings__icon-btn" onClick={startEditingWsName} title="Edit workspace name">
                  <span className="material-symbols-outlined" style={{ fontSize: 15 }}>edit</span>
                </button>
              </span>
            )}
          </div>
        </div>
        <div className="settings__actions">
          <button type="button" className="settings__btn settings__btn--danger" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </section>

      {/* ── Billing ── */}
      <section className="settings__section">
        <div className="settings__heading">Billing</div>

        {billing?.type === 'past_due' && (
          <div className="settings__banner settings__banner--warning">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>warning</span>
            <span>Your payment method needs updating.</span>
            <button type="button" className="settings__banner-cta" onClick={handlePortal} disabled={portalLoading}>
              {portalLoading ? 'Opening…' : 'Update payment'}
            </button>
          </div>
        )}

        {sub ? (
          <>
            <div className="settings__rows">
              <div className="settings__row">
                <span>Plan</span>
                <span className="settings__row-value">
                  {capitalize(sub.plan)}
                  <span className={`settings__badge settings__badge--${billing!.type === 'active' ? 'green' : billing!.type === 'canceled' ? 'amber' : 'red'}`}>
                    {billing!.type === 'active' ? 'Active' : billing!.type === 'canceled' ? 'Canceled' : 'Past due'}
                  </span>
                </span>
              </div>
              <div className="settings__row">
                <span>Interval</span>
                <span className="settings__row-value">{capitalize(sub.interval)}</span>
              </div>
              {price != null && (
                <div className="settings__row">
                  <span>Price</span>
                  <span className="settings__row-value">${price}/{sub.interval === 'monthly' ? 'mo' : 'yr'}</span>
                </div>
              )}
              <div className="settings__row">
                <span>{billing!.type === 'canceled' ? 'Access until' : 'Renews on'}</span>
                <span className="settings__row-value">{formatDate(sub.current_period_end)}</span>
              </div>
              <div className="settings__row">
                <span>Credit balance</span>
                <span className="settings__row-value">
                  {balance.toLocaleString()} credits
                  <button type="button" className="settings__buy-btn" onClick={() => setBuyCreditsOpen(true)}>
                    <span className="material-symbols-outlined" style={{ fontSize: 15 }}>add_circle</span>
                    Buy Credits
                  </button>
                </span>
              </div>
            </div>

            <div className="settings__actions">
              <button type="button" className="settings__link" onClick={handlePortal} disabled={portalLoading}>
                Change plan <span className="material-symbols-outlined" style={{ fontSize: 14 }}>open_in_new</span>
              </button>

              {billing!.type === 'active' && (
                <button type="button" className="settings__btn settings__btn--ghost" onClick={() => setCancelModalOpen(true)}>
                  Cancel subscription
                </button>
              )}

              {billing!.type === 'canceled' && (
                <button type="button" className="settings__btn settings__btn--primary" onClick={handleUncancel} disabled={uncancelLoading}>
                  {uncancelLoading ? 'Reactivating…' : 'Reactivate subscription'}
                </button>
              )}
            </div>

            <div className="settings__links">
              <button type="button" className="settings__link" onClick={handlePortal} disabled={portalLoading}>
                Manage payment <span className="material-symbols-outlined" style={{ fontSize: 14 }}>open_in_new</span>
              </button>
              <button type="button" className="settings__link" onClick={handlePortal} disabled={portalLoading}>
                View invoices <span className="material-symbols-outlined" style={{ fontSize: 14 }}>open_in_new</span>
              </button>
            </div>
          </>
        ) : (
          <div className="settings__empty">
            <p>No active subscription.</p>
            {billing?.type === 'trial_locked' && billing.trial.credits > 0 && (
              <p className="settings__empty-detail">
                Your {billing.trial.credits} trial credits are locked. Subscribe to unlock them.
              </p>
            )}
            <Link href={`/workspace/${workspaceId}/compare-plans`} className="settings__btn settings__btn--primary">
              Choose a plan
            </Link>
          </div>
        )}
      </section>

      <Modal open={cancelModalOpen} onOpenChange={setCancelModalOpen} width={420}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '8px 0' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#f59e0b' }}>warning</span>
          <ModalTitle className="vc-modal__title" style={{ textAlign: 'center' }}>Cancel subscription?</ModalTitle>
          <div style={{ fontSize: 13, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.6 }}>
            Your access and credits will remain active until the end of your current billing period
            {sub ? ` on ${formatDate(sub.current_period_end)}` : ''}. After that, you won't be able to generate new content.
          </div>
        </div>
        <div className="vc-modal__footer" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="vc-modal__btn vc-modal__btn--ghost"
            onClick={() => setCancelModalOpen(false)}
          >
            Keep plan
          </button>
          <button
            type="button"
            className="vc-modal__btn vc-modal__btn--danger"
            disabled={cancelLoading}
            onClick={handleCancel}
          >
            {cancelLoading ? 'Canceling…' : 'Yes, cancel subscription'}
          </button>
        </div>
      </Modal>

      <BuyCreditsModal
        open={buyCreditsOpen}
        onOpenChange={setBuyCreditsOpen}
        context="standalone"
        workspaceId={workspaceId}
        billingStatus={billing?.type === 'active' || billing?.type === 'canceled' || billing?.type === 'past_due' ? billing.type : undefined}
        accessUntil={billing?.type === 'canceled' ? billing.sub.current_period_end : undefined}
      />
    </div>
  )
}
