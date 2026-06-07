import { inngest } from '@/lib/inngest'
import { createServiceClient } from '@/lib/supabase/service'
import { handleEvent } from '@/lib/billing/handler'

export const processBillingEvent = inngest.createFunction(
  {
    id: 'process-billing-event',
    retries: 3,
    triggers: [{ event: 'billing/polar.webhook' }],
  },
  async ({ event, step }) => {
    const db = createServiceClient()
    const polarEventId = event.data.polarEventId

    const record = await step.run('fetch-billing-event', async () => {
      const { data } = await db
        .from('billing_events')
        .select('*')
        .eq('polar_event_id', polarEventId)
        .single()

      if (!data) throw new Error(`billing event not found: ${polarEventId}`)
      return data
    })

    if (record.status === 'processed') return { skipped: true }

    await step.run('claim-event', async () => {
      const { data: claimed } = await db
        .from('billing_events')
        .update({ status: 'processing' })
        .eq('polar_event_id', polarEventId)
        .eq('status', 'pending')
        .select('id')
        .single()

      if (!claimed) throw new Error('already claimed or not pending')
    })

    const result = await step.run('handle-event', async () => {
      return (await handleEvent(record.payload, polarEventId)) ?? null
    })

    if (result && 'trialCreated' in result) {
      await step.sendEvent('schedule-trial-lock', {
        name: 'billing/trial.lock-scheduled',
        data: result.trialCreated,
      })
    }

    if (result && 'subscribed' in result) {
      await step.sendEvent('notify-loops-subscribed', {
        name: 'loops/user.subscribed',
        data: result.subscribed,
      })
    }

    await step.run('mark-processed', async () => {
      await db
        .from('billing_events')
        .update({ status: 'processed', processed_at: new Date().toISOString() })
        .eq('polar_event_id', polarEventId)
    })

    return { processed: true }
  }
)
