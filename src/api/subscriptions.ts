/**
 * Subscriptions API (user-facing)
 */
import api from './client'

// ─── Types ────────────────────────────────────────

export type SubscriptionStatus = 'active' | 'past_due' | 'cancelled' | 'expired'

export interface SubscriptionPlan {
  id: string
  name: string
  slug: string
  description: string | null
  monthly_price_cents: number
  currency: string
  diagnostics_per_month: number
  features: string[] | null
  sort_order: number
}

export interface UserSubscription {
  id: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  current_period_start: string
  current_period_end: string
  diagnostics_remaining: number
  diagnostics_used_this_period: number
  coupon_code: string | null
  created_at: string
  cancelled_at: string | null
}

export interface CreateSubscriptionRequest {
  plan_id: string
  coupon_code?: string
}

export interface SubscriptionCreateResponse {
  subscription_id: string
  stripe_client_secret: string | null
  status: string
  message: string
}

export interface ChangePlanRequest {
  new_plan_id: string
}

export interface CancelSubscriptionResponse {
  subscription_id: string
  status: string
  cancels_at: string
  message: string
}

// ─── API calls ────────────────────────────────────

/**
 * Get all available subscription plans
 */
export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await api.get('/subscriptions/plans')
  return response.data
}

/**
 * Create a new subscription
 */
export const createSubscription = async (
  request: CreateSubscriptionRequest
): Promise<SubscriptionCreateResponse> => {
  const response = await api.post('/subscriptions', request)
  return response.data
}

/**
 * Get current user's active subscription
 */
export const getMySubscription = async (): Promise<UserSubscription | null> => {
  try {
    const response = await api.get('/subscriptions/me')
    return response.data
  } catch (error: unknown) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) return null
    throw error
  }
}

/**
 * Cancel a subscription (at end of period)
 */
export const cancelSubscription = async (
  subscriptionId: string
): Promise<CancelSubscriptionResponse> => {
  const response = await api.post(`/subscriptions/${subscriptionId}/cancel`)
  return response.data
}

/**
 * Change subscription plan
 */
export const changePlan = async (
  subscriptionId: string,
  request: ChangePlanRequest
): Promise<UserSubscription> => {
  const response = await api.post(
    `/subscriptions/${subscriptionId}/change-plan`,
    request
  )
  return response.data
}
