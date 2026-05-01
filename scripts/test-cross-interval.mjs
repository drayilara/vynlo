/**
 * Test cross-interval switch:
 * 1. Create monthly sub → activate
 * 2. Cancel monthly (at period end)
 * 3. Immediately subscribe yearly → activate
 * 4. Verify: monthly stays canceled (until period_end), yearly is active, credits granted
 * 5. Simulate old monthly's period_end → revoked event arrives
 * 6. Verify: old monthly goes revoked, new yearly unaffected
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
const STARTER_YR = '290f7bab-e9ec-4cf4-98c1-84714b126fe9'

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

function makeSub(type, subId, productId, status, periodEnd) {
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
      current_period_end: periodEnd ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: status === 'canceled',
      canceled_at: status === 'canceled' ? new Date().toISOString() : null,
      started_at: new Date().toISOString(),
      ends_at: status === 'canceled' ? periodEnd : null,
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

async function showState() {
  const { data: subs } = await db.from('subscriptions')
    .select('polar_subscription_id, plan, interval, status')
    .eq('workspace_id', WS_ID)
    .order('created_at')
  const { data: wallet } = await db.from('wallets')
    .select('balance')
    .eq('workspace_id', WS_ID)
    .single()
  return { subs, balance: wallet?.balance }
}

async function run() {
  const monthlyEnd = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString() // 15 days from now

  // Step 1: Monthly sub → activate
  console.log('=== Step 1: Create + activate monthly starter ===')
  await send(makeSub('subscription.created', 'sub_monthly', STARTER_MO, 'incomplete'))
  await send(makeSub('subscription.active', 'sub_monthly', STARTER_MO, 'active'))
  let state = await showState()
  console.log(state)
  // balance should be 443 + 200 = 643

  // Step 2: Cancel monthly
  console.log('\n=== Step 2: Cancel monthly (at period end) ===')
  await send(makeSub('subscription.canceled', 'sub_monthly', STARTER_MO, 'canceled', monthlyEnd))
  state = await showState()
  console.log(state)

  // Step 3: Subscribe yearly (cross-interval)
  console.log('\n=== Step 3: Create + activate yearly starter ===')
  await send(makeSub('subscription.created', 'sub_yearly', STARTER_YR, 'incomplete'))
  await send(makeSub('subscription.active', 'sub_yearly', STARTER_YR, 'active'))
  state = await showState()
  console.log(state)
  // balance should be 643 + 3000 = 3643? But monthly is still canceled-but-live...
  // overlap guard should see the canceled monthly (period_end in future) and SKIP credits?
  // OR should it grant because the user explicitly switched?

  // Step 4: Simulate old monthly period_end arriving → revoked
  console.log('\n=== Step 4: Old monthly hits period_end → revoked ===')
  await send(makeSub('subscription.revoked', 'sub_monthly', STARTER_MO, 'revoked', new Date().toISOString()))
  state = await showState()
  console.log(state)

  // Analysis
  console.log('\n=== Final analysis ===')
  const monthly = state.subs.find(s => s.polar_subscription_id === 'sub_monthly')
  const yearly = state.subs.find(s => s.polar_subscription_id === 'sub_yearly')
  console.log(`Monthly: ${monthly?.status}`)
  console.log(`Yearly: ${yearly?.status}`)
  console.log(`Balance: ${state.balance}`)

  // The question: did we get yearly credits?
  // If overlap guard blocked: balance = 643 (only monthly credits)
  // If overlap guard allowed: balance = 3643 (monthly + yearly credits)
  if (state.balance === 3643) {
    console.log('\n✓ Cross-interval switch: yearly credits granted correctly')
  } else if (state.balance === 643) {
    console.log('\n✗ Cross-interval switch: yearly credits BLOCKED by overlap guard')
    console.log('  The canceled monthly (still within period) blocked the yearly credit grant')
  } else {
    console.log(`\n? Unexpected balance: ${state.balance}`)
  }
}

run().catch(err => { console.error(err); process.exit(1) })
