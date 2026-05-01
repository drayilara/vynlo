import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { polar } from '@/lib/billing/polar'
import { getPlanMeta, getPackMeta } from '@/lib/billing/config'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { productId, workspaceId } = await req.json()
  if (!productId || !workspaceId) {
    return NextResponse.json({ error: 'Missing productId or workspaceId' }, { status: 400 })
  }

  if (!getPlanMeta(productId) && !getPackMeta(productId)) {
    return NextResponse.json({ error: 'Unknown product' }, { status: 400 })
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL
    ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000')

  try {
    const checkout = await polar.checkouts.create({
      products: [productId],
      externalCustomerId: workspaceId,
      customerEmail: user.email,
      successUrl: `${baseUrl}/workspace/${workspaceId}/checkout-success`,
    })

    return NextResponse.json({ url: checkout.url })
  } catch (err) {
    console.error('[billing/checkout] Polar error:', err)
    return NextResponse.json(
      { error: 'Failed to create checkout session. Please try again.' },
      { status: 502 },
    )
  }
}
