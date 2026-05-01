import type { PlanMeta, PackMeta } from './types'

const IS_PRODUCTION = process.env.NODE_ENV === 'production'

// ─── Subscription products ───────────────────────────────

const PLAN_MAP_PRODUCTION: Record<string, PlanMeta> = {
  'adf8ccf5-f967-4067-b21f-80b4e5ab4c77': { plan: 'starter', interval: 'monthly', rank: 1, credits: 200 },
  '290f7bab-e9ec-4cf4-98c1-84714b126fe9': { plan: 'starter', interval: 'yearly',  rank: 1, credits: 3000 },
  '4dee2c1d-ffe5-4083-9ca2-26050bf222d0': { plan: 'creator', interval: 'monthly', rank: 2, credits: 360 },
  '0a9ab8da-46fb-4f92-8173-a83d927b75c9': { plan: 'creator', interval: 'yearly',  rank: 2, credits: 5400 },
  '35dcfa83-e7bb-43ec-9b86-bddd9669961e': { plan: 'brand',   interval: 'monthly', rank: 3, credits: 800 },
  'c87185a0-fca7-435f-a53f-8f9ce7529592': { plan: 'brand',   interval: 'yearly',  rank: 3, credits: 12000 },
  'a48221a0-85d9-4774-bc90-8bbdfe935090': { plan: 'agency',  interval: 'monthly', rank: 4, credits: 2400 },
  '4e3606f8-8854-45f1-bb6b-e8f54856033c': { plan: 'agency',  interval: 'yearly',  rank: 4, credits: 35880 },
}

const PLAN_MAP_SANDBOX: Record<string, PlanMeta> = {
  '8f5f2f6f-3331-4acc-87fa-e02e0a78f294': { plan: 'starter', interval: 'monthly', rank: 1, credits: 200 },
  '5e27af29-ad9e-4ae8-bdd6-6c49ce22d339': { plan: 'starter', interval: 'yearly',  rank: 1, credits: 3000 },
  '73982c2a-dc6d-46e6-89b7-4be98b9bd35e': { plan: 'creator', interval: 'monthly', rank: 2, credits: 360 },
  'a81f567a-bff9-4e52-b44d-b2f6cc77c994': { plan: 'creator', interval: 'yearly',  rank: 2, credits: 5400 },
  '2b35c8fe-b218-41ba-8097-c9d4ee607397': { plan: 'brand',   interval: 'monthly', rank: 3, credits: 800 },
  '7ebef992-837f-4688-9dac-c53ed5f86feb': { plan: 'brand',   interval: 'yearly',  rank: 3, credits: 12000 },
  'dffcd63c-f6cd-4749-b7dc-95304d8d85fb': { plan: 'agency',  interval: 'monthly', rank: 4, credits: 2400 },
  'ae3f86a7-58a8-4740-85e4-e72067a0a66b': { plan: 'agency',  interval: 'yearly',  rank: 4, credits: 35880 },
}

export const PLAN_MAP = IS_PRODUCTION ? PLAN_MAP_PRODUCTION : PLAN_MAP_SANDBOX

// ─── Credit pack products ────────────────────────────────

const PACK_MAP_PRODUCTION: Record<string, PackMeta> = {
  '14ea16b7-154c-4538-b76c-b2eabb879e58': { credits: 100 },
  '6c98246e-1860-439c-967c-b07840a1a8f1': { credits: 180 },
  '86fcc15d-3371-441a-b3d0-e096ab40c1c0': { credits: 400 },
  'd7719398-97b0-42b3-af53-51367cee1075': { credits: 1200 },
  '90ec171a-8904-440b-96cd-5d90d7ba8f92': { credits: 2400 },
  '9968128e-82bc-407a-b87a-07cdd9f88cbe': { credits: 50, trial: true },
}

const PACK_MAP_SANDBOX: Record<string, PackMeta> = {
  '19fa5af5-3645-437c-a48a-f9145b7c3ccb': { credits: 100 },
  '48ab8ee0-9b1c-4824-8246-a6dc0aa6db72': { credits: 180 },
  '073aa002-1be6-4b5a-8fba-b8dde00dc934': { credits: 400 },
  'ba6208aa-d866-446b-aa2f-0dff35233a5d': { credits: 1200 },
  'aca3a991-695f-45fc-af5a-3a834e2a2c47': { credits: 2400 },
  'b693e893-898f-4f1e-8981-2c616d5038f6': { credits: 50, trial: true },
}

export const PACK_MAP = IS_PRODUCTION ? PACK_MAP_PRODUCTION : PACK_MAP_SANDBOX

// ─── Plan prices (cents) — for proration calculation ─────

const PLAN_PRICES_PRODUCTION: Record<string, number> = {
  'adf8ccf5-f967-4067-b21f-80b4e5ab4c77': 2500,   // Starter Monthly $25
  '290f7bab-e9ec-4cf4-98c1-84714b126fe9': 24000,  // Starter Yearly $240
  '4dee2c1d-ffe5-4083-9ca2-26050bf222d0': 4500,   // Creator Monthly $45
  '0a9ab8da-46fb-4f92-8173-a83d927b75c9': 43200,  // Creator Yearly $432
  '35dcfa83-e7bb-43ec-9b86-bddd9669961e': 10000,  // Brand Monthly $100
  'c87185a0-fca7-435f-a53f-8f9ce7529592': 96000,  // Brand Yearly $960
  'a48221a0-85d9-4774-bc90-8bbdfe935090': 29900,  // Agency Monthly $299
  '4e3606f8-8854-45f1-bb6b-e8f54856033c': 287000, // Agency Yearly $2,870
}

const PLAN_PRICES_SANDBOX: Record<string, number> = {
  '8f5f2f6f-3331-4acc-87fa-e02e0a78f294': 2500,
  '5e27af29-ad9e-4ae8-bdd6-6c49ce22d339': 24000,
  '73982c2a-dc6d-46e6-89b7-4be98b9bd35e': 4500,
  'a81f567a-bff9-4e52-b44d-b2f6cc77c994': 43200,
  '2b35c8fe-b218-41ba-8097-c9d4ee607397': 10000,
  '7ebef992-837f-4688-9dac-c53ed5f86feb': 96000,
  'dffcd63c-f6cd-4749-b7dc-95304d8d85fb': 29900,
  'ae3f86a7-58a8-4740-85e4-e72067a0a66b': 287000,
}

export const PLAN_PRICES = IS_PRODUCTION ? PLAN_PRICES_PRODUCTION : PLAN_PRICES_SANDBOX

/** Get plan price in cents by Polar product ID. */
export function getPlanPrice(productId: string): number | undefined {
  return PLAN_PRICES[productId]
}

// ─── Reverse lookups ─────────────────────────────────────

/** Get plan metadata by Polar product ID. Returns undefined for unknown products. */
export function getPlanMeta(productId: string): PlanMeta | undefined {
  return PLAN_MAP[productId]
}

/** Get pack metadata by Polar product ID. Returns undefined for unknown products. */
export function getPackMeta(productId: string): PackMeta | undefined {
  return PACK_MAP[productId]
}
