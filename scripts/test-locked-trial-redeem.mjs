/**
 * T22: Lock a trial, then subscribe — locked trial credits should redeem into wallet.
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
  // Lock the existing trial
  const { error } = await db.from('trial_credits')
    .update({ status: 'locked' })
    .eq('workspace_id', WS_ID)

  if (error) { console.error('Lock failed:', error.message); process.exit(1) }

  const { data: trial } = await db.from('trial_credits').select('status, credits').eq('workspace_id', WS_ID).single()
  console.log('Trial before subscribe:', trial)

  const { data: wallet } = await db.from('wallets').select('balance').eq('workspace_id', WS_ID).single()
  console.log('Wallet before subscribe:', wallet)
}

run().catch(err => { console.error(err); process.exit(1) })
