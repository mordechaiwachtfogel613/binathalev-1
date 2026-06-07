/**
 * Admin Coupons API
 */
import adminApi from './client'

// ─── Types ────────────────────────────────────────

export type CouponDiscountType =
  | 'percentage'
  | 'fixed_amount'
  | 'override_price'
  | 'package'

export interface Coupon {
  id: string
  code: string
  description: string | null
  discount_type: CouponDiscountType
  discount_value: number | null
  package_diagnostics_count: number | null
  package_validity_days: number | null
  currency: string
  applies_to_subscriptions: boolean
  product_id: string | null
  category_id: string | null
  new_users_only: boolean
  max_redemptions: number | null
  max_per_user: number
  min_order_amount_cents: number
  stackable: boolean
  affiliate_id: string | null
  valid_from: string
  valid_until: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  total_redemptions: number
}

export interface CreateCouponRequest {
  code: string
  description?: string | null
  discount_type: CouponDiscountType
  discount_value?: number | null
  package_diagnostics_count?: number | null
  package_validity_days?: number | null
  currency?: string
  applies_to_subscriptions?: boolean
  product_id?: string | null
  category_id?: string | null
  new_users_only?: boolean
  max_redemptions?: number | null
  max_per_user?: number
  min_order_amount_cents?: number
  stackable?: boolean
  affiliate_id?: string | null
  valid_from?: string
  valid_until?: string | null
  is_active?: boolean
}

export interface UpdateCouponRequest {
  description?: string | null
  discount_value?: number | null
  max_redemptions?: number | null
  max_per_user?: number
  min_order_amount_cents?: number
  stackable?: boolean
  valid_until?: string | null
  is_active?: boolean
}

export interface CouponRedemption {
  id: string
  coupon_id: string
  user_id: string
  user_email: string | null
  order_id: string | null
  subscription_id: string | null
  discount_applied_cents: number
  redeemed_at: string
}

export interface CouponStats {
  total_redemptions: number
  total_discount_cents: number
}

// ─── API calls ────────────────────────────────────

/** List all coupons */
export const listCoupons = async (params?: {
  skip?: number
  limit?: number
  is_active?: boolean
  discount_type?: CouponDiscountType
}): Promise<Coupon[]> => {
  const response = await adminApi.get('/coupons', { params })
  const data = response.data
  return Array.isArray(data) ? data : data.items ?? []
}

/** Get a single coupon */
export const getCoupon = async (id: string): Promise<Coupon> => {
  const response = await adminApi.get(`/coupons/${id}`)
  return response.data
}

/** Create a coupon */
export const createCoupon = async (request: CreateCouponRequest): Promise<Coupon> => {
  const response = await adminApi.post('/coupons', request)
  return response.data
}

/** Update a coupon */
export const updateCoupon = async (
  id: string,
  request: UpdateCouponRequest
): Promise<Coupon> => {
  const response = await adminApi.patch(`/coupons/${id}`, request)
  return response.data
}

/** Delete a coupon */
export const deleteCoupon = async (id: string): Promise<void> => {
  await adminApi.delete(`/coupons/${id}`)
}

/** Get coupon stats */
export const getCouponStats = async (id: string): Promise<CouponStats> => {
  const response = await adminApi.get(`/coupons/${id}/stats`)
  return response.data
}

/** List redemptions for a coupon */
export const getCouponRedemptions = async (
  id: string,
  params?: { skip?: number; limit?: number }
): Promise<CouponRedemption[]> => {
  const response = await adminApi.get(`/coupons/${id}/redemptions`, { params })
  return response.data
}
