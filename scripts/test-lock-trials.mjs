/**
 * Test the lock-trials cron by creating an expired trial and calling the cron endpoint.
 * Usage: node scripts/test-lock-trials.mjs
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

async function run() {
  // Insert an expired trial (expires_at = 1 hour ago)
  const { error: insertErr } = await db.from('trial_credits').upsert({
    workspace_id: WS_ID,
    credits: 50,
    status: 'active',
    expires_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  }, { onConflict: 'workspace_id' })

  if (insertErr) {
    console.error('Insert failed:', insertErr.message)
    process.exit(1)
  }

  console.log('Inserted expired trial (expires_at = 1hr ago, status = active)')

  // Verify before
  const { data: before } = await db.from('trial_credits').select('status, expires_at').eq('workspace_id', WS_ID).single()
  console.log('Before cron:', before)

  // Call the cron endpoint
  const res = await fetch('http://localhost:3000/api/cron/lock-trials', {
    headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
  })
  const result = await res.json()
  console.log('Cron response:', result)

  // Verify after
  const { data: after } = await db.from('trial_credits').select('status, expires_at').eq('workspace_id', WS_ID).single()
  console.log('After cron:', after)

  if (after.status === 'locked') {
    console.log('\nT34 PASSED: trial locked successfully')
  } else {
    console.log('\nT34 FAILED: status is', after.status)
  }
}

run().catch(err => {
  console.error('Failed:', err)
  process.exit(1)
})
