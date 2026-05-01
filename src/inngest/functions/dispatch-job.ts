import { inngest } from '@/lib/inngest'
import { createServiceClient } from '@/lib/supabase/service'
import { tryDispatch } from '@/lib/job-engine/engine'
import type { Vendor } from '@/lib/job-engine/types'

const VENDOR_SLEEP_SECONDS: Record<string, number> = {
  kie: 10,
  replicate: 60,
  heygen: 60,
}

const MAX_DISPATCH_ATTEMPTS = 5

export const dispatchJob = inngest.createFunction(
  {
    id: 'dispatch-job',
    retries: 2,
    triggers: [{ event: 'jobs/dispatch.requested' }],
  },
  async ({ event, step }) => {
    const { jobId, vendor, modelId, payload } = event.data as {
      jobId: string
      vendor: Vendor
      modelId: string
      payload: Record<string, unknown>
    }

    for (let attempt = 0; attempt < MAX_DISPATCH_ATTEMPTS; attempt++) {
      const result = await step.run(`dispatch-${attempt}`, async () => {
        const db = createServiceClient()
        const { data: job } = await db
          .from('jobs')
          .select('status')
          .eq('id', jobId)
          .single()

        if (!job || job.status !== 'queued') return 'already_handled'

        const success = await tryDispatch(jobId, vendor, modelId, payload)
        if (success) return 'dispatched'

        // Check if tryDispatch marked it as failed (vendor error) vs rate-limited
        const { data: after } = await db
          .from('jobs')
          .select('status')
          .eq('id', jobId)
          .single()

        return after?.status === 'queued' ? 'rate_limited' : 'already_handled'
      })

      if (result !== 'rate_limited') {
        return { status: result, jobId }
      }

      // Rate-limited — sleep for the vendor's window then retry
      if (attempt < MAX_DISPATCH_ATTEMPTS - 1) {
        const sleepSec = VENDOR_SLEEP_SECONDS[vendor] ?? 60
        await step.sleep(`rate-wait-${attempt}`, `${sleepSec}s`)
      }
    }

    return { status: 'rate_limit_exhausted', jobId }
  }
)
