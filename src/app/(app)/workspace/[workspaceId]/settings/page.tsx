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
    setTimeout(() => {
      wsNameInputRef.current?.focus()
      wsNameInputRef.current?.select()
    }, 0)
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

      {/* ── Account card ── */}
      <section className="settings__card">
        <div className="settings__identity">
          <div className="settings__name">{user?.user_metadata?.full_name || '—'}</div>
          <div className="settings__email">
            {user?.email || '—'}
            {user?.email && (
              <button type="button" className="settings__icon-btn" onClick={handleCopyEmail} title="Copy email">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>content_copy</span>
              </button>
            )}
          </div>
        </div>

        <div className="settings__divider" />

        <div className="settings__workspace">
          {wsNameEditing ? (
            <span
              className="settings__edit-group"
              onBlur={(e) => {
                if (wsNameSaving) return
                // Save when focus leaves the edit group entirely (clicking ✕ still cancels)
                if (e.currentTarget.contains(e.relatedTarget as Node)) return
                saveWsName()
              }}
            >
              <input
                ref={wsNameInputRef}
                type="text"
                className="settings__edit-input"
                value={wsNameDraft}
                maxLength={40}
                onChange={(e) => setWsNameDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveWsName(); if (e.key === 'Escape') cancelEditingWsName() }}
                disabled={wsNameSaving}
              />
              <button type="button" className="settings__icon-btn settings__icon-btn--save" onClick={saveWsName} disabled={wsNameSaving} title="Save">
                {wsNameSaving ? (
                  <span className="material-symbols-outlined animate-spin" style={{ fontSize: 16 }}>progress_activity</span>
                ) : (
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                )}
              </button>
              <button type="button" className="settings__icon-btn" onClick={cancelEditingWsName} disabled={wsNameSaving} title="Cancel">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
              </button>
              <span className="settings__edit-hint">
                <kbd>↵</kbd> save · <kbd>esc</kbd> cancel
              </span>
            </span>
          ) : (
            <div className="settings__ws-display">
              <span className="settings__ws-name" onClick={startEditingWsName} title="Click to rename">{wsName || '—'}</span>
              <button type="button" className="settings__icon-btn" onClick={startEditingWsName} title="Edit workspace name">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
              </button>
            </div>
          )}
          <div className="settings__supporting">Workspace</div>
        </div>

        <div className="settings__card-footer">
          <button type="button" className="settings__btn settings__btn--danger" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </section>

      {/* ── Plan card ── */}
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
          <section className="settings__card">
            <div className="settings__plan-header">
              <div className="settings__plan-name">{capitalize(sub.plan)}</div>
              <span className={`settings__badge settings__badge--${billing!.type === 'active' ? 'green' : billing!.type === 'canceled' ? 'amber' : 'red'}`}>
                {billing!.type === 'active' ? 'Active' : billing!.type === 'canceled' ? 'Canceled' : 'Past due'}
              </span>
            </div>
            <div className="settings__plan-detail">
              {price != null && <>${price}/{sub.interval === 'monthly' ? 'mo' : 'yr'} · </>}
              Billed {sub.interval}
            </div>
            <div className="settings__plan-detail">
              {billing!.type === 'canceled' ? 'Access until' : 'Renews'} {formatDate(sub.current_period_end)}
            </div>

            <div className="settings__card-footer">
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
          </section>

          {/* ── Credits card ── */}
          <section className="settings__card settings__card--credits">
            <div className="settings__credits-value">{balance.toLocaleString()}</div>
            <div className="settings__supporting">credits remaining</div>
            <div className="settings__card-footer">
              <button type="button" className="settings__buy-btn" onClick={() => setBuyCreditsOpen(true)}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add_circle</span>
                Buy credits
              </button>
            </div>
          </section>

          {/* ── Payment links ── */}
          <div className="settings__links">
            <button type="button" className="settings__link" onClick={handlePortal} disabled={portalLoading}>
              Manage payment method <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_forward</span>
            </button>
            <button type="button" className="settings__link" onClick={handlePortal} disabled={portalLoading}>
              View invoices <span className="material-symbols-outlined" style={{ fontSize: 14 }}>arrow_forward</span>
            </button>
          </div>
        </>
      ) : (
        <section className="settings__card">
          <div className="settings__empty">
            <p>No active subscription.</p>
            {billing?.type === 'trial_active' && (
              <p className="settings__empty-detail">
                You&apos;re on the {billing.trial.kind === 'free' ? 'free trial' : 'paid trial'} — {billing.trial.credits} credit{billing.trial.credits === 1 ? '' : 's'} left.
              </p>
            )}
            {billing?.type === 'trial_locked' && billing.trial.credits > 0 && (
              <p className="settings__empty-detail">
                Your {billing.trial.credits} trial credits are locked. Subscribe to unlock them.
              </p>
            )}
            <Link href={`/workspace/${workspaceId}/activate`} className="settings__btn settings__btn--primary">
              {billing?.type === 'trial_active' && billing.trial.kind === 'free' ? 'Upgrade' : 'Choose a plan'}
            </Link>
          </div>
        </section>
      )}

      <Modal open={cancelModalOpen} onOpenChange={setCancelModalOpen} width={420}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '8px 0' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 36, color: 'var(--warning-500)' }}>warning</span>
          <ModalTitle className="vc-modal__title" style={{ textAlign: 'center' }}>Cancel subscription?</ModalTitle>
          <div style={{ fontSize: 14, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.6 }}>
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
