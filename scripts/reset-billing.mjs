/**
 * Reset billing state for a workspace to simulate different scenarios.
 *
 * Usage: node scripts/reset-billing.mjs [state]
 *
 * States:
 *   none          — Fresh user, no billing history (default)
 *   free_trial    — Free starter trial: 20 credits, nano models only, no clock
 *   trial_active  — Paid ($5) trial: 50 credits, every model, no clock
 *   trial_locked  — Locked legacy 48h trial, 35 credits preserved
 *   active        — Active subscription (Starter Monthly, 200 credits)
 *   canceled      — Canceled sub, access until period end, 150 credits
 *   past_due      — Past due sub (payment retry), 80 credits
 *   revoked       — Revoked sub (generation blocked), 50 credits retained
 *   low_credits   — Active sub with only 5 credits
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.development
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// Load env from .env.development
const envPath = resolve(process.cwd(), '.env.development')
const envFile = readFileSync(envPath, 'utf8')
const env = Object.fromEntries(
  envFile.split('\n')
    .filter(line => line && !line.startsWith('#'))
    .map(line => {
      const [key, ...rest] = line.split('=')
      return [key.trim(), rest.join('=').trim().replace(/^"|"$/g, '')]
    })
)

const WS_ID = process.argv[3] || 'f7a8e8c0-17c0-4b17-884c-419cc53c9ae0'
const STATE = process.argv[2] || 'none'
const STARTER_MONTHLY = '8f5f2f6f-3331-4acc-87fa-e02e0a78f294' // sandbox starter monthly

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const now = new Date()
const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
const periodEndPast = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
const trialExpired = new Date(now.getTime() - 60 * 60 * 1000).toISOString()

async function ok(promise, label) {
  const { error } = await promise
  if (error) { console.error(`  ✗ ${label}:`, error.message); process.exit(1) }
  console.log(`  ✓ ${label}`)
}

// ── State setters ──

const states = {
  none: async () => {
    await ok(db.from('wallets').update({ balance: 0, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 0')
    console.log('\n→ State: none (fresh user, redirects to /activate)')
  },

  free_trial: async () => {
    await ok(db.from('wallets').update({ balance: 0, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 0')
    await ok(db.from('trial_credits').upsert({ workspace_id: WS_ID, kind: 'free', credits: 20, status: 'active', expires_at: null, first_video_generated: false, redeemed_at: null }), 'trial → free (20 credits)')
    console.log('\n→ State: free trial (20 credits, nano models only, no clock)')
  },

  trial_active: async () => {
    await ok(db.from('wallets').update({ balance: 0, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 0')
    await ok(db.from('trial_credits').upsert({ workspace_id: WS_ID, kind: 'paid', credits: 50, status: 'active', expires_at: null, first_video_generated: false, redeemed_at: null }), 'trial → paid (50 credits)')
    console.log('\n→ State: paid trial (50 credits, every model, no clock)')
  },

  trial_locked: async () => {
    await ok(db.from('wallets').update({ balance: 0, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 0')
    await ok(db.from('trial_credits').upsert({ workspace_id: WS_ID, kind: 'paid', credits: 35, status: 'locked', expires_at: trialExpired }), 'trial → locked (35 credits)')
    console.log('\n→ State: trial_locked (legacy 48h trial, 35 credits preserved)')
  },

  active: async () => {
    await ok(db.from('wallets').update({ balance: 200, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 200')
    await ok(db.from('subscriptions').insert({
      workspace_id: WS_ID, polar_subscription_id: 'sub_test_active', polar_product_id: STARTER_MONTHLY,
      plan: 'starter', interval: 'monthly', status: 'active', current_period_end: periodEnd,
    }), 'subscription → active')
    console.log('\n→ State: active (Starter Monthly, 200 credits)')
  },

  canceled: async () => {
    await ok(db.from('wallets').update({ balance: 150, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 150')
    await ok(db.from('subscriptions').insert({
      workspace_id: WS_ID, polar_subscription_id: 'sub_test_canceled', polar_product_id: STARTER_MONTHLY,
      plan: 'starter', interval: 'monthly', status: 'canceled', current_period_end: periodEnd,
    }), 'subscription → canceled')
    console.log('\n→ State: canceled (access until period end, 150 credits)')
  },

  past_due: async () => {
    await ok(db.from('wallets').update({ balance: 80, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 80')
    await ok(db.from('subscriptions').insert({
      workspace_id: WS_ID, polar_subscription_id: 'sub_test_pastdue', polar_product_id: STARTER_MONTHLY,
      plan: 'starter', interval: 'monthly', status: 'past_due', current_period_end: periodEnd,
    }), 'subscription → past_due')
    console.log('\n→ State: past_due (payment retry, 80 credits)')
  },

  revoked: async () => {
    await ok(db.from('wallets').update({ balance: 50, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 50')
    await ok(db.from('subscriptions').insert({
      workspace_id: WS_ID, polar_subscription_id: 'sub_test_revoked', polar_product_id: STARTER_MONTHLY,
      plan: 'starter', interval: 'monthly', status: 'revoked', current_period_end: periodEndPast,
    }), 'subscription → revoked')
    console.log('\n→ State: revoked (generation blocked, 50 credits retained)')
  },

  low_credits: async () => {
    await ok(db.from('wallets').update({ balance: 5, reserved: 0 }).eq('workspace_id', WS_ID), 'wallet → 5')
    await ok(db.from('subscriptions').insert({
      workspace_id: WS_ID, polar_subscription_id: 'sub_test_lowcred', polar_product_id: STARTER_MONTHLY,
      plan: 'starter', interval: 'monthly', status: 'active', current_period_end: periodEnd,
    }), 'subscription → active (low credits)')
    console.log('\n→ State: low_credits (active sub, only 5 credits)')
  },
}

// ── Main ──

async function reset() {
  if (!states[STATE]) {
    console.error(`Unknown state: ${STATE}`)
    console.error('Valid: none, trial_active, trial_locked, active, canceled, past_due, revoked, low_credits')
    process.exit(1)
  }

  console.log(`\nResetting workspace ${WS_ID} → ${STATE}\n`)

  // Clear all billing data
  console.log('Clearing billing data...')
  await ok(db.from('billing_events').delete().neq('id', '00000000-0000-0000-0000-000000000000'), 'billing_events')
  await ok(db.from('orders').delete().eq('workspace_id', WS_ID), 'orders')
  await ok(db.from('subscriptions').delete().eq('workspace_id', WS_ID), 'subscriptions')
  await ok(db.from('trial_credits').delete().eq('workspace_id', WS_ID), 'trial_credits')

  // Clean up trial test jobs
  const { data: trialJobs } = await db.from('jobs').select('id').eq('workspace_id', WS_ID).eq('billing_mode', 'trial')
  if (trialJobs?.length) {
    await db.from('jobs').delete().eq('billing_mode', 'trial').eq('workspace_id', WS_ID)
    console.log(`  ✓ deleted ${trialJobs.length} trial test jobs`)
  }

  // Set target state
  console.log(`\nApplying state: ${STATE}...`)
  await states[STATE]()

  console.log(`\nDone. Test at: http://localhost:3000/workspace/${WS_ID}/activate`)
}

reset().catch(err => { console.error('Failed:', err); process.exit(1) })
