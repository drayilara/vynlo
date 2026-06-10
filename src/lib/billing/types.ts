// ─── Database row types ──────────────────────────────────

export interface Subscription {
  id: string
  workspace_id: string
  polar_subscription_id: string
  polar_product_id: string
  plan: PlanName
  interval: PlanInterval
  status: SubscriptionStatus
  current_period_end: string
  pending_update: PendingUpdate | null
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  workspace_id: string
  polar_order_id: string
  product_id: string
  credits: number
  type: 'pack_purchase' | 'trial_pack'
  created_at: string
}

export type TrialKind = 'free' | 'paid'

export interface TrialCredit {
  workspace_id: string
  kind: TrialKind
  credits: number
  status: 'active' | 'locked' | 'redeemed'
  first_video_generated: boolean
  expires_at: string | null
  redeemed_at: string | null
  created_at: string
}

export interface BillingEvent {
  id: string
  polar_event_id: string
  event_type: string
  status: 'pending' | 'processing' | 'processed' | 'failed'
  payload: PolarWebhookEvent
  error: string | null
  created_at: string
  processed_at: string | null
}

// ─── Plan types ──────────────────────────────────────────

export type PlanName = 'starter' | 'growth' | 'scale'
export type PlanInterval = 'monthly' | 'yearly'
export type SubscriptionStatus = 'incomplete' | 'active' | 'canceled' | 'past_due' | 'revoked' | 'archived'

export interface PlanMeta {
  plan: PlanName
  interval: PlanInterval
  rank: number
  credits: number
}

export interface PackMeta {
  credits: number
  trial?: boolean
}

export interface PendingUpdate {
  id: string
  applies_at: string
  product_id: string
  seats?: number
}

// ─── Billing state (frontend-facing) ─────────────────────

export type BillingState =
  | { type: 'active';       sub: Subscription }
  | { type: 'canceled';     sub: Subscription; accessUntil: Date }
  | { type: 'past_due';     sub: Subscription }
  | { type: 'revoked' }
  | { type: 'trial_active'; trial: TrialCredit }
  | { type: 'trial_locked'; trial: TrialCredit }
  | { type: 'none' }

// ─── Generation gate ─────────────────────────────────────

export type GenerationGateResult =
  | { allowed: true }
  | { allowed: false; reason: 'no_access';            modal: 'subscription_required' }
  | { allowed: false; reason: 'trial_locked';         modal: 'trial_ended' }
  | { allowed: false; reason: 'model_locked';         modal: 'upgrade_required' }
  | { allowed: false; reason: 'insufficient_credits'; modal: 'top_up_required'; shortfall: number }

// ─── Polar webhook event shapes (camelCase — @polar-sh/nextjs deserializes) ──

export type PolarEventType =
  | 'subscription.created'
  | 'subscription.active'
  | 'subscription.updated'
  | 'subscription.canceled'
  | 'subscription.uncanceled'
  | 'subscription.revoked'
  | 'order.paid'

export interface PolarCustomer {
  id: string
  externalId: string | null
  email: string
  name: string | null
  metadata: Record<string, unknown>
}

export interface PolarSubscriptionData {
  id: string
  productId: string
  customerId: string
  customer: PolarCustomer
  status: string
  currentPeriodStart: string
  currentPeriodEnd: string
  cancelAtPeriodEnd: boolean
  canceledAt: string | null
  startedAt: string | null
  endsAt: string | null
  endedAt: string | null
  amount: number
  currency: string
  recurringInterval: string
  pendingUpdate: PendingUpdate | null
  modifiedAt?: string | null
  metadata: Record<string, unknown>
}

export interface PolarOrderSubscription {
  id: string
  status: string
  productId: string
  currentPeriodEnd: string
  recurringInterval?: string
}

export interface PolarOrderData {
  id: string
  productId: string
  customerId: string
  customer: PolarCustomer
  subscriptionId: string | null
  subscription: PolarOrderSubscription | null
  status: string
  paid: boolean
  billingReason: 'purchase' | 'subscription_create' | 'subscription_cycle' | 'subscription_update'
  totalAmount: number
  currency: string
  modifiedAt?: string | null
  metadata: Record<string, unknown>
}

export interface PolarSubscriptionEvent {
  type: PolarEventType
  timestamp: string
  data: PolarSubscriptionData
}

export interface PolarOrderEvent {
  type: 'order.paid'
  timestamp: string
  data: PolarOrderData
}

export type PolarWebhookEvent = PolarSubscriptionEvent | PolarOrderEvent
