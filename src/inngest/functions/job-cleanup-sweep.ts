import { inngest } from '@/lib/inngest'
import { createServiceClient } from '@/lib/supabase/service'
import { tryDispatch } from '@/lib/job-engine/engine'
import { releaseJobCredits } from '@/lib/job-engine/billing'
import type { Vendor } from '@/lib/job-engine/types'

/**
 * Safety-net cron: catches orphaned queued jobs, stale running jobs,
 * and unreleased credits. Runs every 5 minutes.
 */
export const jobCleanupSweep = inngest.createFunction(
  {
    id: 'job-cleanup-sweep',
    retries: 2,
    triggers: [{ cron: '*/5 * * * *' }],
  },
  async ({ step }) => {
    // 1. Dispatch stuck queued jobs (older than 2 min, no dispatched_at)
    const dispatched = await step.run('drain-stuck-queued', async () => {
      const db = createServiceClient()
      const staleThreshold = new Date(Date.now() - 2 * 60 * 1000).toISOString()

      const { data: stuck } = await db
        .from('jobs')
        .select('id, vendor, model_id, payload')
        .eq('status', 'queued')
        .is('dispatched_at', null)
        .lt('created_at', staleThreshold)
        .order('created_at', { ascending: true })
        .limit(20)

      let count = 0
      for (const job of stuck ?? []) {
        const ok = await tryDispatch(job.id, job.vendor as Vendor, job.model_id, job.payload)
        if (ok) count++
      }

      if (count > 0) console.log(`[job-cleanup-sweep] dispatched ${count} stuck jobs`)
      return count
    })

    // 2. Timeout stale running jobs (older than 30 min)
    const timedOut = await step.run('timeout-stale-running', async () => {
      const db = createServiceClient()
      const staleThreshold = new Date(Date.now() - 30 * 60 * 1000).toISOString()

      const { data } = await db
        .from('jobs')
        .update({
          status: 'failed',
          error_message: 'Job timed out after 30 minutes',
          completed_at: new Date().toISOString(),
        })
        .eq('status', 'running')
        .lt('started_at', staleThreshold)
        .select('id')

      const count = data?.length ?? 0
      await Promise.all((data ?? []).map(j => releaseJobCredits(j.id)))

      if (count > 0) console.log(`[job-cleanup-sweep] timed out ${count} stale jobs`)
      return count
    })

    // 3. Release orphaned credits (terminal jobs still in 'reserved')
    const orphaned = await step.run('release-orphaned-credits', async () => {
      const db = createServiceClient()
      const threshold = new Date(Date.now() - 5 * 60 * 1000).toISOString()

      const { data } = await db
        .from('jobs')
        .select('id')
        .in('status', ['succeeded', 'failed'])
        .eq('billing_status', 'reserved')
        .lt('completed_at', threshold)

      const count = data?.length ?? 0
      await Promise.all((data ?? []).map(j => releaseJobCredits(j.id)))

      if (count > 0) console.log(`[job-cleanup-sweep] released ${count} orphaned credits`)
      return count
    })

    return { dispatched, timedOut, orphaned }
  }
)
