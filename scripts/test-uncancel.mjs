/**
 * Test uncancel flow:
 * 1. Create + activate sub
 * 2. Cancel (subscription.canceled)
 * 3. Uncancel (subscription.uncanceled)
 * 4. Verify status back to active, credits untouched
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
const STARTER_MO = 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77'

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

function makeSub(type, status) {
  return {
    type,
    timestamp: new Date().toISOString(),
    data: {
      id: 'sub_uncancel_test',
      modified_at: new Date().toISOString(),
      product_id: STARTER_MO,
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test', metadata: {} },
      status,
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: status === 'canceled',
      canceled_at: status === 'canceled' ? new Date().toISOString() : null,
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

async function send(payload) {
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
  await new Promise(r => setTimeout(r, 2000))
}

async function getState() {
  const { data: sub } = await db.from('subscriptions')
    .select('status')
    .eq('polar_subscription_id', 'sub_uncancel_test')
    .single()
  const { data: wallet } = await db.from('wallets')
    .select('balance')
    .eq('workspace_id', WS_ID)
    .single()
  return { subStatus: sub?.status, balance: wallet?.balance }
}

async function run() {
  // Step 1: Create + activate
  console.log('=== Step 1: Create + activate ===')
  await send(makeSub('subscription.created', 'incomplete'))
  await send(makeSub('subscription.active', 'active'))
  let state = await getState()
  console.log(`Status: ${state.subStatus}, Balance: ${state.balance}`)
  // balance = 443 + 200 = 643

  // Step 2: Cancel
  console.log('\n=== Step 2: Cancel ===')
  await send(makeSub('subscription.canceled', 'canceled'))
  state = await getState()
  console.log(`Status: ${state.subStatus}, Balance: ${state.balance}`)

  if (state.subStatus !== 'canceled') {
    console.log('✗ FAILED: expected canceled'); return
  }

  // Step 3: Uncancel
  console.log('\n=== Step 3: Uncancel ===')
  await send(makeSub('subscription.uncanceled', 'active'))
  state = await getState()
  console.log(`Status: ${state.subStatus}, Balance: ${state.balance}`)

  if (state.subStatus === 'active' && state.balance === 643) {
    console.log('\n✓ UNCANCEL TEST PASSED: status=active, credits untouched (643)')
  } else {
    console.log(`\n✗ UNCANCEL TEST FAILED: status=${state.subStatus}, balance=${state.balance}`)
  }
}

run().catch(err => { console.error(err); process.exit(1) })
