import { inngest } from '@/lib/inngest'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Safety-net cron: locks any active trials past their expires_at.
 * Catches the rare case where the event-driven lock fails to fire.
 */
export const sweepExpiredTrials = inngest.createFunction(
  {
    id: 'sweep-expired-trials',
    retries: 2,
    triggers: [{ cron: '0 */6 * * *' }],
  },
  async ({ step }) => {
    const result = await step.run('lock-orphaned-trials', async () => {
      const db = createServiceClient()

      const { data, error } = await db
        .from('trial_credits')
        .update({ status: 'locked' })
        .eq('status', 'active')
        .lt('expires_at', new Date().toISOString())
        .select('workspace_id')

      if (error) throw new Error(`sweep failed: ${error.message}`)

      const locked = data?.length ?? 0
      if (locked > 0) {
        console.log(`[sweep-expired-trials] locked ${locked} orphaned trials`)
      }

      return { locked }
    })

    return result
  }
)
