/**
 * Insert a mock billing event and trigger Inngest processing.
 *
 * Usage: node scripts/test-billing-event.mjs <event_type>
 *
 * Available: subscription.created, subscription.active, order.paid.trial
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

const db = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

const EVENTS = {
  'subscription.created': {
    type: 'subscription.created',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77', // starter monthly
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'incomplete',
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: false,
      canceled_at: null,
      started_at: null,
      ends_at: null,
      ended_at: null,
      amount: 2500,
      currency: 'usd',
      recurring_interval: 'month',
      pending_update: null,
      metadata: {},
    },
  },

  'subscription.active': {
    type: 'subscription.active',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77', // starter monthly
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'active',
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
  },

  'subscription.updated.upgrade': {
    type: 'subscription.updated',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: '4dee2c1d-ffe5-4083-9ca2-26050bf222d0', // creator monthly (upgrade from starter)
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'active',
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: false,
      canceled_at: null,
      started_at: new Date().toISOString(),
      ends_at: null,
      ended_at: null,
      amount: 4500,
      currency: 'usd',
      recurring_interval: 'month',
      pending_update: null,
      metadata: {},
    },
  },

  'subscription.updated.downgrade': {
    type: 'subscription.updated',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77', // starter monthly (downgrade from creator)
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'active',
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
  },

  'subscription.canceled': {
    type: 'subscription.canceled',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77',
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'canceled',
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      cancel_at_period_end: true,
      canceled_at: new Date().toISOString(),
      started_at: new Date().toISOString(),
      ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      ended_at: null,
      amount: 2500,
      currency: 'usd',
      recurring_interval: 'month',
      pending_update: null,
      metadata: {},
    },
  },

  'subscription.uncanceled': {
    type: 'subscription.uncanceled',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77',
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'active',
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
  },

  'subscription.revoked': {
    type: 'subscription.revoked',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77',
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      status: 'revoked',
      current_period_start: new Date().toISOString(),
      current_period_end: new Date().toISOString(),
      cancel_at_period_end: false,
      canceled_at: null,
      started_at: new Date().toISOString(),
      ends_at: new Date().toISOString(),
      ended_at: new Date().toISOString(),
      amount: 2500,
      currency: 'usd',
      recurring_interval: 'month',
      pending_update: null,
      metadata: {},
    },
  },

  'order.paid.pack': {
    type: 'order.paid',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_order_pack_001',
      modified_at: new Date().toISOString(),
      product_id: '14ea16b7-154c-4538-b76c-b2eabb879e58', // starter pack (100 credits)
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      subscription_id: null,
      status: 'paid',
      paid: true,
      billing_reason: 'purchase',
      total_amount: 1200,
      currency: 'usd',
      metadata: {},
    },
  },

  'order.paid.sub-order': {
    type: 'order.paid',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_order_sub_001',
      modified_at: new Date().toISOString(),
      product_id: 'adf8ccf5-f967-4067-b21f-80b4e5ab4c77', // starter monthly (sub product, not a pack)
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      subscription_id: 'test_sub_001', // has subscription_id → should be ignored
      status: 'paid',
      paid: true,
      billing_reason: 'subscription_cycle',
      total_amount: 2500,
      currency: 'usd',
      metadata: {},
    },
  },

  'order.paid.trial': {
    type: 'order.paid',
    timestamp: new Date().toISOString(),
    data: {
      id: 'test_order_trial_001',
      modified_at: new Date().toISOString(),
      product_id: '9968128e-82bc-407a-b87a-07cdd9f88cbe', // trial pack
      customer_id: 'test_cust_001',
      customer: { id: 'test_cust_001', external_id: WS_ID, email: 'test@vynlo.com', name: 'Test User', metadata: {} },
      subscription_id: null,
      status: 'paid',
      paid: true,
      billing_reason: 'purchase',
      total_amount: 500,
      currency: 'usd',
      metadata: {},
    },
  },
}

const eventType = process.argv[2]
if (!eventType || !EVENTS[eventType]) {
  console.log('Usage: node scripts/test-billing-event.mjs <event_type>')
  console.log('Available:', Object.keys(EVENTS).join(', '))
  process.exit(1)
}

const payload = EVENTS[eventType]
const polarEventId = `${payload.type}:${payload.data.id}:${payload.data.modified_at}`

async function run() {
  console.log(`\nInserting billing_events row: ${polarEventId}`)

  const { error: insertError } = await db.from('billing_events').upsert({
    polar_event_id: polarEventId,
    event_type: payload.type,
    status: 'pending',
    payload: payload,
  }, { onConflict: 'polar_event_id', ignoreDuplicates: true })

  if (insertError) {
    console.error('Insert failed:', insertError.message)
    process.exit(1)
  }

  console.log('Sending Inngest event...')

  const res = await fetch('http://localhost:8288/e/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'billing/polar.webhook',
      data: { polarEventId },
    }),
  })

  const result = await res.json()
  console.log('Inngest response:', JSON.stringify(result, null, 2))
  console.log('\nCheck Inngest dashboard at http://localhost:8288 for run status.')
  console.log('Check billing_events table for status transition: pending → processing → processed')
}

run().catch(err => {
  console.error('Failed:', err)
  process.exit(1)
})
