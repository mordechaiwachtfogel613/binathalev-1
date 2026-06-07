/**
 * Admin Affiliates API
 */
import adminApi from './client'

// ─── Types ────────────────────────────────────────

export interface Affiliate {
  id: string
  user_id: string | null
  name: string
  email: string
  company: string | null
  commission_percent: number | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  total_referrals: number
  active_coupons_count: number
  total_orders: number
  total_revenue_cents: number
}

export interface CreateAffiliateRequest {
  name: string
  email: string
  company?: string | null
  commission_percent?: number | null
  notes?: string | null
  user_id?: string | null
  is_active?: boolean
}

export interface UpdateAffiliateRequest {
  name?: string
  email?: string
  company?: string | null
  commission_percent?: number | null
  notes?: string | null
  is_active?: boolean
}

export interface AffiliateStats {
  total_referrals: number
  total_orders: number
  total_revenue_cents: number
  active_coupons_count: number
}

export interface AffiliateReferral {
  id: string
  referred_user_id: string
  referred_user_email: string | null
  coupon_code: string | null
  order_id: string | null
  order_amount_cents: number | null
  created_at: string
}

export interface CreateAffiliateCouponRequest {
  code: string
  description?: string | null
  discount_type: 'percentage' | 'fixed_amount' | 'override_price' | 'package'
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
  valid_until?: string | null
  is_active?: boolean
}

// ─── API calls ────────────────────────────────────

/** List all affiliates */
export const listAffiliates = async (params?: {
  skip?: number
  limit?: number
  is_active?: boolean
}): Promise<Affiliate[]> => {
  const response = await adminApi.get('/affiliates', { params })
  const data = response.data
  return Array.isArray(data) ? data : data.items ?? []
}

/** Get a single affiliate */
export const getAffiliate = async (id: string): Promise<Affiliate> => {
  const response = await adminApi.get(`/affiliates/${id}`)
  return response.data
}

/** Create an affiliate */
export const createAffiliate = async (
  request: CreateAffiliateRequest
): Promise<Affiliate> => {
  const response = await adminApi.post('/affiliates', request)
  return response.data
}

/** Update an affiliate */
export const updateAffiliate = async (
  id: string,
  request: UpdateAffiliateRequest
): Promise<Affiliate> => {
  const response = await adminApi.patch(`/affiliates/${id}`, request)
  return response.data
}

/** Delete an affiliate */
export const deleteAffiliate = async (id: string): Promise<void> => {
  await adminApi.delete(`/affiliates/${id}`)
}

/** Get affiliate stats */
export const getAffiliateStats = async (id: string): Promise<AffiliateStats> => {
  const response = await adminApi.get(`/affiliates/${id}/stats`)
  return response.data
}

/** List referrals for an affiliate */
export const getAffiliateReferrals = async (
  id: string,
  params?: { skip?: number; limit?: number }
): Promise<AffiliateReferral[]> => {
  const response = await adminApi.get(`/affiliates/${id}/referrals`, { params })
  return response.data
}

/** Create a coupon linked to this affiliate */
export const createAffiliateCoupon = async (
  affiliateId: string,
  request: CreateAffiliateCouponRequest
): Promise<any> => {
  const response = await adminApi.post(
    `/affiliates/${affiliateId}/coupons`,
    request
  )
  return response.data
}
