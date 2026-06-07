import { inngest } from '@/lib/inngest'
import { updateLoopsContact } from '@/lib/loops/client'

export const markSubscribedInLoops = inngest.createFunction(
  {
    id: 'mark-subscribed-in-loops',
    retries: 3,
    triggers: [{ event: 'loops/user.subscribed' }],
  },
  async ({ event, step }) => {
    const { email, plan } = event.data

    // email is sourced from Polar (external boundary) — guard before the write
    if (!email) return { skipped: 'no-email' }

    await step.run('update-contact', () =>
      updateLoopsContact(email, { subscriptionStatus: 'active', plan }),
    )

    return { ok: true }
  },
)
