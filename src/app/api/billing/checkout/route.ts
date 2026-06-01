import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { polar } from '@/lib/billing/polar'
import { getPlanMeta, getPackMeta, getPlanPrice } from '@/lib/billing/config'
import { TRIAL_PRICE, getPackPrice, getPackName } from '@/lib/billing/plans'
import { trackServerEvent } from '@/lib/meta-capi'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { productId, workspaceId, eventId } = await req.json()
  if (!productId || !workspaceId) {
    return NextResponse.json({ error: 'Missing productId or workspaceId' }, { status: 400 })
  }

  const planMeta = getPlanMeta(productId)
  const packMeta = getPackMeta(productId)
  if (!planMeta && !packMeta) {
    return NextResponse.json({ error: 'Unknown product' }, { status: 400 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')

  // Purchase kind — lets checkout-success fire the right browser event (Subscribe only for plans).
  const co = planMeta ? 'plan' : packMeta?.trial ? 'trial' : 'pack'

  try {
    const checkout = await polar.checkouts.create({
      products: [productId],
      externalCustomerId: workspaceId,
      customerEmail: user.email,
      successUrl: `${baseUrl}/workspace/${workspaceId}/checkout-success?co=${co}`,
    })

    // Meta CAPI: InitiateCheckout
    const contentName = planMeta
      ? `${planMeta.plan}_${planMeta.interval}`
      : packMeta?.trial ? 'trial' : (getPackName(productId) ?? productId)
    const price = planMeta
      ? (getPlanPrice(productId) ?? 0) / 100
      : packMeta?.trial ? TRIAL_PRICE : (getPackPrice(productId) ?? 0)

    await trackServerEvent('InitiateCheckout', {
      email: user.email!,
      externalId: workspaceId,
      clientIp: (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined,
      clientUserAgent: req.headers.get('user-agent') ?? undefined,
      fbc: req.cookies.get('_fbc')?.value || undefined,
      fbp: req.cookies.get('_fbp')?.value || undefined,
    }, { value: price, currency: 'USD', content_name: contentName },
      undefined, typeof eventId === 'string' ? eventId : undefined)

    return NextResponse.json({ url: checkout.url })
  } catch (err) {
    console.error('[billing/checkout] Polar error:', err)
    return NextResponse.json(
      { error: 'Failed to create checkout session. Please try again.' },
      { status: 502 },
    )
  }
}
