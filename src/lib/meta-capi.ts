import { createHash } from 'crypto'
import { META_PIXEL_ID, META_API_VERSION } from './meta-config'

const PIXEL_ID = META_PIXEL_ID
const API_VERSION = META_API_VERSION

type CAPIEventName =
  | 'CompleteRegistration'
  | 'InitiateCheckout'
  | 'StartTrial'
  | 'Subscribe'
  | 'Purchase'

interface CAPIUserData {
  email: string
  externalId?: string
  clientIp?: string
  clientUserAgent?: string
  fbc?: string
  fbp?: string
}

interface CAPICustomData {
  value?: number
  currency?: string
  content_name?: string
}

function sha256(value: string): string {
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex')
}

/**
 * Send a server-side (CAPI) event to Meta.
 * Pass `eventId` to share an event_id with the matching browser pixel event so Meta
 * deduplicates the two copies. Awaited so the request actually completes before a
 * serverless function freezes (a bare fire-and-forget fetch can be dropped on Vercel).
 */
export async function trackServerEvent(
  eventName: CAPIEventName,
  userData: CAPIUserData,
  customData?: CAPICustomData,
  sourceUrl?: string,
  eventId?: string,
) {
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!token) {
    console.warn('[meta-capi] META_CAPI_ACCESS_TOKEN missing — skipped', eventName)
    return
  }

  // Email is required for matching; without it the event is useless. Guard rather
  // than letting sha256(undefined) throw — tracking must never break the caller (billing webhook).
  if (!userData.email) {
    console.warn('[meta-capi] missing email — skipped', eventName)
    return
  }

  // Everything below (payload build incl. sha256, the fetch) is wrapped so a tracking
  // failure is logged and swallowed, never propagated to the awaiting billing handler.
  try {
    const id = eventId ?? crypto.randomUUID()
    const testEventCode = process.env.META_TEST_EVENT_CODE

    const payload = {
      data: [{
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        event_source_url: sourceUrl,
        event_id: id,
        user_data: {
          em: [sha256(userData.email)],
          external_id: userData.externalId ? [sha256(userData.externalId)] : undefined,
          client_ip_address: userData.clientIp,
          client_user_agent: userData.clientUserAgent,
          fbc: userData.fbc,
          fbp: userData.fbp,
        },
        custom_data: customData ? {
          value: customData.value,
          currency: customData.currency,
          content_name: customData.content_name,
        } : undefined,
      }],
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    }

    console.log('[meta-capi] →', eventName, {
      event_id: id,
      value: customData?.value,
      currency: customData?.currency,
      content_name: customData?.content_name,
      has_email: !!userData.email,
      has_external_id: !!userData.externalId,
      has_fbc: !!userData.fbc,
      has_fbp: !!userData.fbp,
      test_event_code: testEventCode ?? null,
    })

    const url = `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events?access_token=${token}`

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json().catch(() => null)
    if (res.ok) {
      console.log('[meta-capi] ←', eventName, res.status, json)
    } else {
      console.error('[meta-capi] ← error', eventName, res.status, json)
    }
  } catch (err) {
    console.error('[meta-capi] failed to send event:', eventName, (err as Error).message)
  }
}
