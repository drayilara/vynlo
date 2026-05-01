import { Webhooks } from '@polar-sh/nextjs'
import { createServiceClient } from '@/lib/supabase/service'
import { inngest } from '@/lib/inngest'

export const POST = Webhooks({
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,

  onPayload: async (payload) => {
    const event = payload as unknown as { type: string; timestamp?: string; data: { id: string; modifiedAt?: string } & Record<string, unknown> }

    // Only process billing-relevant events — skip checkout, organization, etc.
    const HANDLED_TYPES = [
      'subscription.created', 'subscription.active', 'subscription.updated',
      'subscription.canceled', 'subscription.uncanceled', 'subscription.revoked',
      'order.paid',
    ]
    if (!HANDLED_TYPES.includes(event.type)) return

    const ts = event.data.modifiedAt ?? event.timestamp ?? new Date().toISOString()
    const polarEventId = `${event.type}:${event.data.id}:${ts}`

    const db = createServiceClient()

    await db.from('billing_events').upsert(
      {
        polar_event_id: polarEventId,
        event_type: event.type,
        status: 'pending',
        payload: event,
      },
      { onConflict: 'polar_event_id', ignoreDuplicates: true }
    )

    await inngest.send({
      id: polarEventId,
      name: 'billing/polar.webhook',
      data: { polarEventId },
    })
  },
})
