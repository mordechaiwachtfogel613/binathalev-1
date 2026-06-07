/**
 * Admin Subscriptions API
 */
import adminApi from './client'

// ─── Types ────────────────────────────────────────

export type SubscriptionStatus = 'active' | 'past_due' | 'cancelled' | 'expired'

export interface SubscriptionPlan {
  id: string
  name: string
  slug: string
  description: string | null
  monthly_price_cents: number
  currency: string
  prices: Record<string, number> | null
  diagnostics_per_month: number
  stripe_price_id: string | null
  features: string[] | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  active_subscribers: number
}

export interface CreatePlanRequest {
  name: string
  slug: string
  description?: string | null
  monthly_price_cents: number
  currency?: string
  prices?: Record<string, number> | null
  diagnostics_per_month: number
  stripe_price_id?: string | null
  features?: string[] | null
  sort_order?: number
  is_active?: boolean
}

export interface UpdatePlanRequest {
  name?: string
  description?: string | null
  monthly_price_cents?: number
  prices?: Record<string, number> | null
  diagnostics_per_month?: number
  stripe_price_id?: string | null
  features?: string[] | null
  sort_order?: number
  is_active?: boolean
}

export interface UserSubscription {
  id: string
  user_id: string
  user_email: string | null
  user_name: string | null
  plan_id: string
  plan_name: string
  plan_slug: string
  stripe_subscription_id: string | null
  status: SubscriptionStatus
  current_period_start: string
  current_period_end: string
  diagnostics_remaining: number
  diagnostics_used_this_period: number
  coupon_id: string | null
  coupon_code: string | null
  created_at: string
  cancelled_at: string | null
}

export interface AssignSubscriptionRequest {
  user_id: string
  plan_id: string
  months?: number
  coupon_code?: string
  notes?: string
}

// ─── API calls ────────────────────────────────────

/** List all subscription plans */
export const listPlans = async (params?: {
  include_inactive?: boolean
}): Promise<SubscriptionPlan[]> => {
  const response = await adminApi.get('/subscriptions/plans', { params })
  const data = response.data
  return Array.isArray(data) ? data : data.items ?? []
}

/** Get a single plan */
export const getPlan = async (id: string): Promise<SubscriptionPlan> => {
  const response = await adminApi.get(`/subscriptions/plans/${id}`)
  return response.data
}

/** Create a plan */
export const createPlan = async (
  request: CreatePlanRequest
): Promise<SubscriptionPlan> => {
  const response = await adminApi.post('/subscriptions/plans', request)
  return response.data
}

/** Update a plan */
export const updatePlan = async (
  id: string,
  request: UpdatePlanRequest
): Promise<SubscriptionPlan> => {
  const response = await adminApi.patch(`/subscriptions/plans/${id}`, request)
  return response.data
}

/** Delete a plan */
export const deletePlan = async (id: string): Promise<void> => {
  await adminApi.delete(`/subscriptions/plans/${id}`)
}

/** List all user subscriptions */
export const listSubscriptions = async (params?: {
  skip?: number
  limit?: number
  status?: SubscriptionStatus
  plan_id?: string
}): Promise<UserSubscription[]> => {
  const response = await adminApi.get('/subscriptions', { params })
  const data = response.data
  return Array.isArray(data) ? data : data.items ?? []
}

/** Admin: assign a subscription to a user manually */
export const assignSubscription = async (
  request: AssignSubscriptionRequest
): Promise<UserSubscription> => {
  const response = await adminApi.post('/subscriptions/assign', request)
  return response.data
}
