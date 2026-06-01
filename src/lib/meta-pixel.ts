import { META_PIXEL_ID } from './meta-config'

const PIXEL_ID = META_PIXEL_ID

type MetaEventName =
  | 'CompleteRegistration'
  | 'InitiateCheckout'
  | 'StartTrial'
  | 'Subscribe'

type MetaEventParams = Record<string, string | number | boolean | undefined>

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

/** Re-init pixel with user data for Advanced Matching */
export function identifyUser(email: string, externalId?: string) {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('init', PIXEL_ID, {
      em: email,
      ...(externalId && { external_id: externalId }),
    })
  }
}

/**
 * Fire a standard Meta event.
 * Pass `eventId` to share an event_id with the matching server-side CAPI event so
 * Meta deduplicates the browser + server copies. Omit it for a random one-off id.
 */
export function trackMeta(event: MetaEventName, params?: MetaEventParams, eventId?: string) {
  const id = eventId ?? crypto.randomUUID()
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', event, params, { eventID: id })
    console.log('[meta-pixel] →', event, { eventID: id, ...params })
  } else {
    console.warn('[meta-pixel] fbq not ready — dropped', event, { eventID: id, ...params })
  }
}
