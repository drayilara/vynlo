/**
 * Test archive flow:
 * 1. Create sub → activate → revoke
 * 2. Create NEW sub → old revoked sub should be archived
 * 3. Also tests plan change (starter → creator on new sub)
 *
 * Leaves data in DB for inspection.
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'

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

const WS_ID = 'a16f7f67-e8b5-4d6e-8e8e-32e993898b92'
const INNGEST_URL = 'http://localhost:8288/e/test'

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

function makeSubEvent(type, subId, productId, status) {
  return {
    type,
    timestamp: new Date().toISOString(),
    data: {
      id: subId,
      modified_at: new Date().toISOString(),
      product_id: productId,
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test', metadata: {} },
      status,
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: false,
      canceled_at: null,
      started_at: new Date().toISOString(),
      ends_at: null,
      ended_at: null,
      amount: 2500,
      currency: 'usd',
      recurring_interval: 'month',
      pending_update: null,
      metadata: {},
    },
  }
}

async function sendEvent(payload) {
  const polarEventId = `${payload.type}:${payload.data.id}:${payload.data.modified_at}`

  await db.from('billing_events').upsert({
    polar_event_id: polarEventId,
    event_type: payload.type,
    status: 'pending',
    payload,
  }, { onConflict: 'polar_event_id', ignoreDuplicates: true })

  await fetch(INNGEST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'billing/polar.webhook', data: { polarEventId } }),
  })

  // Wait for processing
  await new Promise(r => setTimeout(r, 2000))
}

async function showSubs() {
  const { data } = await db.from('subscriptions')
    .select('polar_subscription_id, plan, status')
    .eq('workspace_id', WS_ID)
    .order('created_at')
  return data
}

async function run() {
  const STARTER = 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77'
  const CREATOR = '4dee2c1d-ffe5-4083-9ca2-26050bf222d0'

  // Step 1: Create first sub (starter) → activate → revoke
  console.log('--- Step 1: Create starter sub, activate, then revoke ---')
  await sendEvent(makeSubEvent('subscription.created', 'sub_first', STARTER, 'incomplete'))
  await sendEvent(makeSubEvent('subscription.active', 'sub_first', STARTER, 'active'))
  await sendEvent(makeSubEvent('subscription.revoked', 'sub_first', STARTER, 'revoked'))

  console.log('Subs after revoke:', await showSubs())

  // Step 2: Create second sub (creator) — should archive the revoked one
  console.log('\n--- Step 2: Create creator sub (should archive revoked) ---')
  await sendEvent(makeSubEvent('subscription.created', 'sub_second', CREATOR, 'incomplete'))

  const subs = await showSubs()
  console.log('Subs after new sub created:', subs)

  const archived = subs.find(s => s.polar_subscription_id === 'sub_first')
  const newSub = subs.find(s => s.polar_subscription_id === 'sub_second')

  if (archived?.status === 'archived' && newSub?.status === 'incomplete') {
    console.log('\n✓ ARCHIVE TEST PASSED: old revoked sub archived, new sub created')
  } else {
    console.log('\n✗ ARCHIVE TEST FAILED')
    console.log('  Expected: sub_first=archived, sub_second=incomplete')
    console.log('  Got:', archived?.status, newSub?.status)
  }

  // Step 3: Activate second sub → should grant creator credits (360)
  console.log('\n--- Step 3: Activate creator sub ---')
  await sendEvent(makeSubEvent('subscription.active', 'sub_second', CREATOR, 'active'))

  const { data: wallet } = await db.from('wallets').select('balance').eq('workspace_id', WS_ID).single()
  // Expected: 443 (baseline) + 200 (first sub) + 360 (second sub) = 1003
  console.log('Final wallet balance:', wallet.balance)
  console.log('Expected: 1003 (443 + 200 starter + 360 creator)')

  if (wallet.balance === 1003) {
    console.log('\n✓ CREDIT GRANT TEST PASSED')
  } else {
    console.log('\n✗ CREDIT GRANT TEST FAILED')
  }

  // Show final billing_events
  const { data: events } = await db.from('billing_events')
    .select('polar_event_id, event_type, status, error')
    .order('created_at')
  console.log('\n--- All billing_events (left in DB for inspection) ---')
  events.forEach(e => console.log(`  ${e.event_type} | ${e.status} | ${e.error ?? 'ok'}`))

  console.log('\n--- All subscriptions ---')
  const finalSubs = await showSubs()
  finalSubs.forEach(s => console.log(`  ${s.polar_subscription_id} | ${s.plan} | ${s.status}`))
}

run().catch(err => { console.error(err); process.exit(1) })
