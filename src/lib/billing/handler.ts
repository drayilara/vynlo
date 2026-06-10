import { createServiceClient } from '@/lib/supabase/service'
import { getPlanMeta, getPackMeta, getPlanPrice } from './config'
import { trackServerEvent } from '@/lib/meta-capi'
import { getActiveSub } from './queries'
import { TRIAL_PRICE, getPackPrice, getPackName } from './plans'
import type { PolarWebhookEvent, PolarSubscriptionEvent, PolarOrderEvent } from './types'

/** Throw on Supabase errors so Inngest retries the step. */
function assertOk({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(`db error: ${error.message}`)
}

// ─── Main dispatcher ────────────────────────────────────

export async function handleEvent(event: PolarWebhookEvent, polarEventId: string) {
  // Group 1: Status-only events — find row by polar_subscription_id, no workspaceId needed
  switch (event.type) {
    case 'subscription.canceled':
      return handleSubscriptionCanceled(event)
    case 'subscription.uncanceled':
      return handleSubscriptionUncanceled(event)
    case 'subscription.revoked':
      return handleSubscriptionRevoked(event)
  }

  // Group 2 & 3: Need workspaceId from customer.externalId
  const workspaceId = event.data?.customer?.externalId
  if (!workspaceId) {
    console.warn(`[billing/handler] skipping event ${polarEventId}: missing customer.externalId`)
    return
  }

  switch (event.type) {
    case 'subscription.created':
      return handleSubscriptionCreated(event, workspaceId)
    case 'subscription.active':
      return handleSubscriptionActive(event)
    case 'subscription.updated':
      return handleSubscriptionUpdated(event)
    case 'order.paid':
      return handleOrderPaid(event as PolarOrderEvent, workspaceId, polarEventId)
  }
}

// ─── subscription.created — row setup only, NO credits ──

async function handleSubscriptionCreated(event: PolarSubscriptionEvent, workspaceId: string) {
  const meta = getPlanMeta(event.data.productId)
  if (!meta) throw new Error(`unknown product: ${event.data.productId}`)

  const db = createServiceClient()

  // Archive revoked subs + canceled subs past their period end
  await db.from('subscriptions')
    .update({ status: 'archived', updated_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .eq('status', 'revoked')

  await db.from('subscriptions')
    .update({ status: 'archived', updated_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .eq('status', 'canceled')
    .lt('current_period_end', new Date().toISOString())

  assertOk(await db.from('subscriptions').upsert({
    workspace_id: workspaceId,
    polar_subscription_id: event.data.id,
    polar_product_id: event.data.productId,
    plan: meta.plan,
    interval: meta.interval,
    status: event.data.status,
    current_period_end: event.data.currentPeriodEnd,
    pending_update: null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'polar_subscription_id' }))
}

// ─── subscription.active — status update only, NO credits ──

async function handleSubscriptionActive(event: PolarSubscriptionEvent) {
  const db = createServiceClient()
  assertOk(await db.from('subscriptions')
    .update({
      status: 'active',
      current_period_end: event.data.currentPeriodEnd,
      updated_at: new Date().toISOString(),
    })
    .eq('polar_subscription_id', event.data.id))
}

// ─── subscription.updated — row update only, NO credits ──

async function handleSubscriptionUpdated(event: PolarSubscriptionEvent) {
  const newMeta = getPlanMeta(event.data.productId)
  if (!newMeta) throw new Error(`unknown product: ${event.data.productId}`)

  const db = createServiceClient()
  assertOk(await db.from('subscriptions')
    .update({
      polar_product_id: event.data.productId,
      plan: newMeta.plan,
      interval: newMeta.interval,
      status: event.data.status,
      current_period_end: event.data.currentPeriodEnd,
      pending_update: event.data.pendingUpdate ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('polar_subscription_id', event.data.id))
}

// ─── subscription.canceled ──────────────────────────────

async function handleSubscriptionCanceled(event: PolarSubscriptionEvent) {
  const db = createServiceClient()
  assertOk(await db.from('subscriptions')
    .update({ status: 'canceled', updated_at: new Date().toISOString() })
    .eq('polar_subscription_id', event.data.id))
}

// ─── subscription.uncanceled ────────────────────────────

async function handleSubscriptionUncanceled(event: PolarSubscriptionEvent) {
  const db = createServiceClient()
  assertOk(await db.from('subscriptions')
    .update({ status: 'active', updated_at: new Date().toISOString() })
    .eq('polar_subscription_id', event.data.id))
}

// ─── subscription.revoked ───────────────────────────────

async function handleSubscriptionRevoked(event: PolarSubscriptionEvent) {
  const db = createServiceClient()
  assertOk(await db.from('subscriptions')
    .update({
      status: 'revoked',
      current_period_end: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('polar_subscription_id', event.data.id))
}

// ─── order.paid — THE credit-granting event ─────────────

async function handleOrderPaid(event: PolarOrderEvent, workspaceId: string, polarEventId: string) {
  const db = createServiceClient()

  // Route by billing reason
  switch (event.data.billingReason) {
    case 'subscription_create':
      return handleSubscriptionOrder(event, workspaceId, polarEventId)
    case 'subscription_cycle':
      return handleRenewalOrder(event, workspaceId, polarEventId)
    case 'subscription_update':
      return handleUpgradeOrder(event, workspaceId, polarEventId)
    case 'purchase':
      return handlePackOrder(event, workspaceId, polarEventId)
  }
}

// ── Initial subscription order ──

async function handleSubscriptionOrder(event: PolarOrderEvent, workspaceId: string, polarEventId: string) {
  const sub = event.data.subscription
  if (!sub) return

  const meta = getPlanMeta(sub.productId)
  if (!meta) throw new Error(`unknown product: ${sub.productId}`)

  const db = createServiceClient()

  // Idempotency: check if we already recorded this order
  const { data: existing } = await db
    .from('orders')
    .select('id')
    .eq('polar_order_id', event.data.id)
    .single()
  if (existing) return

  // Archive old subs
  await db.from('subscriptions')
    .update({ status: 'archived', updated_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .eq('status', 'revoked')

  await db.from('subscriptions')
    .update({ status: 'archived', updated_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .eq('status', 'canceled')
    .lt('current_period_end', new Date().toISOString())

  // Upsert subscription row
  assertOk(await db.from('subscriptions').upsert({
    workspace_id: workspaceId,
    polar_subscription_id: sub.id,
    polar_product_id: sub.productId,
    plan: meta.plan,
    interval: meta.interval,
    status: 'active',
    current_period_end: sub.currentPeriodEnd,
    pending_update: null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'polar_subscription_id' }))

  // Grant plan credits FIRST (if this fails, no order recorded → retry is safe)
  assertOk(await db.rpc('add_credits', { p_workspace_id: workspaceId, p_amount: meta.credits }))

  // Redeem trial credits if any
  const { data: trial } = await db
    .from('trial_credits')
    .select('credits, status')
    .eq('workspace_id', workspaceId)
    .in('status', ['active', 'locked'])
    .single()

  if (trial) {
    assertOk(await db.rpc('add_credits', { p_workspace_id: workspaceId, p_amount: trial.credits }))
    assertOk(await db.from('trial_credits')
      .update({ status: 'redeemed', redeemed_at: new Date().toISOString() })
      .eq('workspace_id', workspaceId))
  }

  // Record the order LAST (idempotency guard — if retry happens, order exists → skip)
  assertOk(await db.from('orders').insert({
    workspace_id: workspaceId,
    polar_order_id: event.data.id,
    product_id: sub.productId,
    credits: meta.credits,
    type: 'pack_purchase',
  }))

  // Meta CAPI: Subscribe (event_id shared with the browser pixel for dedup)
  const planPrice = (getPlanPrice(sub.productId) ?? 0) / 100
  await trackServerEvent('Subscribe', {
    email: event.data.customer.email,
    externalId: workspaceId,
  }, { value: planPrice, currency: 'USD', content_name: `${meta.plan}_${meta.interval}` },
    undefined, `subscribe:${sub.id}`)

  return { subscribed: { email: event.data.customer.email, plan: meta.plan } }
}

// ── Renewal order ──

async function handleRenewalOrder(event: PolarOrderEvent, workspaceId: string, polarEventId: string) {
  const sub = event.data.subscription
  if (!sub) return

  const meta = getPlanMeta(sub.productId)
  if (!meta) return

  const db = createServiceClient()

  // Idempotency guard
  const { data: existing } = await db
    .from('orders')
    .select('id')
    .eq('polar_order_id', event.data.id)
    .single()
  if (existing) return

  // Grant renewal credits first, record order last (idempotency)
  assertOk(await db.rpc('add_credits', { p_workspace_id: workspaceId, p_amount: meta.credits }))

  assertOk(await db.from('orders').insert({
    workspace_id: workspaceId,
    polar_order_id: event.data.id,
    product_id: sub.productId,
    credits: meta.credits,
    type: 'pack_purchase',
  }))

  // Update period end
  assertOk(await db.from('subscriptions')
    .update({ current_period_end: sub.currentPeriodEnd, updated_at: new Date().toISOString() })
    .eq('polar_subscription_id', sub.id))
}

// ── Upgrade order ──

async function handleUpgradeOrder(event: PolarOrderEvent, workspaceId: string, polarEventId: string) {
  const sub = event.data.subscription
  if (!sub) return

  const newMeta = getPlanMeta(sub.productId)
  if (!newMeta) return

  const db = createServiceClient()

  // Idempotency guard
  const { data: existing } = await db
    .from('orders')
    .select('id')
    .eq('polar_order_id', event.data.id)
    .single()
  if (existing) return

  // Grant prorated credits based on what was actually charged
  // Works for both upgrades and downgrades — if totalAmount > 0, user paid and deserves credits
  let creditsToGrant = 0

  if (event.data.totalAmount > 0) {
    const fullPriceCents = getPlanPrice(sub.productId) ?? 0
    const ratio = fullPriceCents > 0 ? event.data.totalAmount / fullPriceCents : 1
    creditsToGrant = Math.round(newMeta.credits * ratio)
    console.log(`[billing/handler] plan change order: totalAmount=${event.data.totalAmount} fullPrice=${fullPriceCents} ratio=${ratio.toFixed(3)} credits=${creditsToGrant}/${newMeta.credits}`)
  } else {
    console.log(`[billing/handler] plan change order: totalAmount=${event.data.totalAmount} — no credits (refund/credit)`)
  }

  // Grant credits first (if any), record order last (idempotency)
  if (creditsToGrant > 0) {
    assertOk(await db.rpc('add_credits', { p_workspace_id: workspaceId, p_amount: creditsToGrant }))
  }

  assertOk(await db.from('orders').insert({
    workspace_id: workspaceId,
    polar_order_id: event.data.id,
    product_id: sub.productId,
    credits: creditsToGrant,
    type: 'pack_purchase',
  }))
}

// ── Pack / trial pack purchase ──

async function handlePackOrder(event: PolarOrderEvent, workspaceId: string, polarEventId: string) {
  const pack = getPackMeta(event.data.productId)
  if (!pack) return
  if (!event.data.paid) return

  const db = createServiceClient()

  if (pack.trial) {
    // Idempotency guard
    const { data: existingOrder } = await db
      .from('orders')
      .select('id')
      .eq('polar_order_id', event.data.id)
      .single()
    if (existingOrder) return

    const { data: existing } = await db
      .from('trial_credits')
      .select('kind, credits, status')
      .eq('workspace_id', workspaceId)
      .single()

    // The $5 trial can only be bought once per workspace
    if (existing?.kind === 'paid') {
      await flagError(polarEventId, 'trial_already_used')
      return
    }

    if (existing) {
      // Upgrade the free trial in place: remaining free credits roll over.
      // Redeemed free credits already went to the wallet — don't double-count them.
      const rollover = existing.status === 'redeemed' ? 0 : existing.credits
      assertOk(await db.from('trial_credits')
        .update({
          kind: 'paid',
          credits: rollover + pack.credits,
          status: 'active',
          expires_at: null,
        })
        .eq('workspace_id', workspaceId))
    } else {
      assertOk(await db.from('trial_credits').insert({
        workspace_id: workspaceId,
        kind: 'paid',
        credits: pack.credits,
        status: 'active',
        expires_at: null,
      }))
    }

    // Record the order LAST (grant first, record last — retry-safe)
    assertOk(await db.from('orders').insert({
      workspace_id: workspaceId,
      polar_order_id: event.data.id,
      product_id: event.data.productId,
      credits: pack.credits,
      type: 'trial_pack',
    }))

    // Meta CAPI: StartTrial (event_id shared with the browser pixel for dedup)
    await trackServerEvent('StartTrial', {
      email: event.data.customer.email,
      externalId: workspaceId,
    }, { value: TRIAL_PRICE, currency: 'USD', content_name: 'trial' },
      undefined, `starttrial:${workspaceId}`)

    return
  }

  // Regular credit pack — requires active subscription
  const activeSub = await getActiveSub(workspaceId)
  if (!activeSub) {
    await flagError(polarEventId, 'pack_purchase_no_active_sub')
    return
  }

  assertOk(await db.from('orders').insert({
    workspace_id: workspaceId,
    polar_order_id: event.data.id,
    product_id: event.data.productId,
    credits: pack.credits,
    type: 'pack_purchase',
  }))

  assertOk(await db.rpc('add_credits', { p_workspace_id: workspaceId, p_amount: pack.credits }))

  // Meta CAPI: Purchase (server-only — credit packs have no browser conversion event)
  await trackServerEvent('Purchase', {
    email: event.data.customer.email,
    externalId: workspaceId,
  }, {
    value: getPackPrice(event.data.productId) ?? 0,
    currency: 'USD',
    content_name: getPackName(event.data.productId) ?? event.data.productId,
  }, undefined, `purchase:${event.data.id}`)
}

// ─── Helpers ────────────────────────────────────────────

async function flagError(polarEventId: string, error: string) {
  const db = createServiceClient()
  await db.from('billing_events')
    .update({ error })
    .eq('polar_event_id', polarEventId)
}
