import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest'
import { processBillingEvent } from '@/inngest/functions/process-billing-event'
import { lockExpiredTrial } from '@/inngest/functions/lock-expired-trial'
import { sweepExpiredTrials } from '@/inngest/functions/sweep-expired-trials'
import { dispatchJob } from '@/inngest/functions/dispatch-job'
import { jobCleanupSweep } from '@/inngest/functions/job-cleanup-sweep'
import { markSubscribedInLoops } from '@/inngest/functions/loops-lifecycle'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    processBillingEvent,
    lockExpiredTrial,
    sweepExpiredTrials,
    dispatchJob,
    jobCleanupSweep,
    markSubscribedInLoops,
  ],
})
