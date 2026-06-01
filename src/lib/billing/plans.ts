import { PLAN_MAP, PACK_MAP } from './config'
import type { PlanName, PlanInterval } from './types'

// ─── Display-friendly plan data ─────────────────────────

export interface PlanFeatures {
  bestFor: string
  videosPerMonth: number
  imagesPerMonth: number
  seats: string
  batchGeneration: boolean
  priorityGeneration: boolean
  support: string
}

export interface PlanDisplay {
  name: PlanName
  features: PlanFeatures
  monthly: { productId: string; price: number; credits: number }
  yearly:  { productId: string; price: number; credits: number; savings: number; monthlyEquiv: number }
}

export const TRIAL_PRICE = 5

const PLAN_PRICES: Record<PlanName, { monthly: number; yearly: number }> = {
  starter: { monthly: 45,  yearly: 432  },
  growth:  { monthly: 100, yearly: 960  },
  scale:   { monthly: 299, yearly: 2870 },
}

const YEARLY_MONTHLY_EQUIV: Record<PlanName, number> = {
  starter: 36, growth: 80, scale: 239,
}

export const PLAN_FEATURES: Record<PlanName, PlanFeatures> = {
  starter: { bestFor: 'Brands getting their first ads out',           videosPerMonth: 22,  imagesPerMonth: 180,  seats: '1',         batchGeneration: true,  priorityGeneration: false, support: 'In-app chat' },
  growth:  { bestFor: 'Brands scaling their creative output',        videosPerMonth: 50,  imagesPerMonth: 400,  seats: '2',         batchGeneration: true,  priorityGeneration: false, support: 'In-app chat' },
  scale:   { bestFor: 'Brands running multiple products or markets', videosPerMonth: 150, imagesPerMonth: 1200, seats: 'Up to 10',  batchGeneration: true,  priorityGeneration: true,  support: 'Dedicated (founder-led)' },
}

export const PLANS: PlanDisplay[] = (() => {
  const grouped = new Map<PlanName, Partial<PlanDisplay>>()

  for (const [productId, meta] of Object.entries(PLAN_MAP)) {
    if (!grouped.has(meta.plan)) grouped.set(meta.plan, { name: meta.plan, features: PLAN_FEATURES[meta.plan] })
    const entry = grouped.get(meta.plan)!
    const prices = PLAN_PRICES[meta.plan]

    if (meta.interval === 'monthly') {
      entry.monthly = { productId, price: prices.monthly, credits: meta.credits }
    } else {
      const monthlyCost = prices.monthly * 12
      entry.yearly = { productId, price: prices.yearly, credits: meta.credits, savings: monthlyCost - prices.yearly, monthlyEquiv: YEARLY_MONTHLY_EQUIV[meta.plan] }
    }
  }

  return (Array.from(grouped.values()) as PlanDisplay[])
    .sort((a, b) => b.monthly.price - a.monthly.price)
})()

// ─── Display-friendly pack data ─────────────────────────

export interface PackDisplay {
  productId: string
  name: string
  credits: number
  price: number
  trial: boolean
}

const PACK_NAMES: Record<number, string> = {
  50:   'Trial Pack',
  100:  'Mini Pack',
  180:  'Starter Pack',
  400:  'Growth Pack',
  1200: 'Scale Pack',
  2400: 'Mega Pack',
}

const PACK_PRICES: Record<number, number> = {
  50:   TRIAL_PRICE,
  100:  12,
  180:  21,
  400:  44,
  1200: 132,
  2400: 252,
}

export const PACKS: PackDisplay[] = Object.entries(PACK_MAP)
  .map(([productId, meta]) => ({
    productId,
    name: PACK_NAMES[meta.credits] ?? `${meta.credits} Credits`,
    credits: meta.credits,
    price: PACK_PRICES[meta.credits] ?? 0,
    trial: meta.trial ?? false,
  }))
  .sort((a, b) => a.credits - b.credits)

// ─── Utilities ──────────────────────────────────────────

/** Returns the cheapest pack whose credits >= shortfall. */
export function findSmallestCoveringPack(shortfall: number): PackDisplay | undefined {
  return PACKS.find(p => !p.trial && p.credits >= shortfall)
}

/** Get a credit pack's dollar price by Polar product ID. Returns undefined for unknown products. */
export function getPackPrice(productId: string): number | undefined {
  return PACKS.find(p => p.productId === productId)?.price
}

/** Get a credit pack's display name by Polar product ID. */
export function getPackName(productId: string): string | undefined {
  return PACKS.find(p => p.productId === productId)?.name
}

/** Reverse lookup: plan name + interval → Polar product ID. */
export function getProductIdForPlan(plan: PlanName, interval: PlanInterval): string | undefined {
  return PLANS.find(p => p.name === plan)?.[interval]?.productId
}
