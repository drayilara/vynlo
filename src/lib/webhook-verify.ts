import crypto from 'crypto'

const TIMESTAMP_TOLERANCE_S = 300 // 5 minutes

// ─── Replicate ──────────────────────────────────────────
// Signed content: `${webhook-id}.${webhook-timestamp}.${rawBody}`
// Key: base64-decode the part after `whsec_` prefix
// Signature header: space-delimited `v1,{base64sig}` entries

export function verifyReplicateWebhook(
  headers: Headers,
  rawBody: string,
): boolean {
  const secret = process.env.REPLICATE_WEBHOOK_SIGNING_KEY
  if (!secret) {
    console.error('[webhook/replicate] REPLICATE_WEBHOOK_SIGNING_KEY not set')
    return false
  }

  const webhookId = headers.get('webhook-id')
  const timestamp = headers.get('webhook-timestamp')
  const signatureHeader = headers.get('webhook-signature')

  if (!webhookId || !timestamp || !signatureHeader) return false

  // Replay protection
  const age = Math.abs(Math.floor(Date.now() / 1000) - parseInt(timestamp, 10))
  if (age > TIMESTAMP_TOLERANCE_S) return false

  // Compute expected signature
  const keyBase64 = secret.startsWith('whsec_') ? secret.slice(6) : secret
  const key = Buffer.from(keyBase64, 'base64')
  const signedContent = `${webhookId}.${timestamp}.${rawBody}`
  const expected = crypto.createHmac('sha256', key).update(signedContent).digest('base64')

  // Compare against any v1 signature in the header
  const signatures = signatureHeader.split(' ')
  for (const sig of signatures) {
    const [version, value] = sig.split(',', 2)
    if (version !== 'v1' || !value) continue
    if (safeEqual(expected, value)) return true
  }

  return false
}

// ─── Kie AI ─────────────────────────────────────────────
// Signed content: `${taskId}.${timestamp}`
// Key: raw hex string
// Signature header: base64-encoded HMAC-SHA256

export function verifyKieWebhook(
  headers: Headers,
  body: Record<string, unknown>,
): boolean {
  const secret = process.env.KIE_WEBHOOK_HMAC_KEY
  if (!secret) {
    console.error('[webhook/kie] KIE_WEBHOOK_HMAC_KEY not set')
    return false
  }

  const timestamp = headers.get('x-webhook-timestamp')
  const signature = headers.get('x-webhook-signature')

  if (!timestamp || !signature) return false

  const data = body.data as Record<string, unknown> | undefined
  const taskId = (data?.taskId ?? data?.task_id) as string | undefined
  if (!taskId) return false

  const signedContent = `${taskId}.${timestamp}`
  const expected = crypto.createHmac('sha256', secret).update(signedContent).digest('base64')

  return safeEqual(expected, signature)
}

// ─── Helpers ────────────────────────────────────────────

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
}
