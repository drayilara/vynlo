import { inngest } from '@/lib/inngest'
import { createServiceClient } from '@/lib/supabase/service'

export const lockExpiredTrial = inngest.createFunction(
  {
    id: 'lock-expired-trial',
    retries: 3,
    triggers: [{ event: 'billing/trial.lock-scheduled' }],
  },
  async ({ event, step }) => {
    await step.sleepUntil('wait-for-expiry', new Date(event.data.expiresAt))

    const result = await step.run('lock-trial', async () => {
      const db = createServiceClient()

      // Trials migrated to no-expiry (expires_at NULL) must never be locked,
      // even by runs that were already sleeping when the migration shipped.
      const { data } = await db
        .from('trial_credits')
        .update({ status: 'locked' })
        .eq('workspace_id', event.data.workspaceId)
        .eq('status', 'active')
        .not('expires_at', 'is', null)
        .select('workspace_id')
        .maybeSingle()

      return { locked: !!data }
    })

    return result
  }
)
