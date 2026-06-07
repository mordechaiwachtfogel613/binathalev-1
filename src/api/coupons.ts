/**
 * Coupons API (user-facing)
 */
import api from './client'

// ─── Types ────────────────────────────────────────

export type CouponDiscountType =
  | 'percentage'
  | 'fixed_amount'
  | 'override_price'
  | 'package'

export interface CouponValidateRequest {
  code: string
  product_id?: string
  order_amount_cents?: number
}

export interface CouponDiscountPreview {
  coupon_code: string
  discount_type: CouponDiscountType
  discount_description: string
  discount_amount_cents: number
  final_price_cents: number | null
}

export interface CouponValidateResponse {
  valid: boolean
  message: string
  preview: CouponDiscountPreview | null
  package_diagnostics_count: number | null
  package_validity_days: number | null
}

export interface RedeemPackageCouponRequest {
  code: string
}

export interface RedeemPackageCouponResponse {
  success: boolean
  message: string
  entitlements_granted: number
  expires_at: string | null
}

// ─── API calls ────────────────────────────────────

/**
 * Validate a coupon code (check if valid, preview discount)
 */
export const validateCoupon = async (
  request: CouponValidateRequest
): Promise<CouponValidateResponse> => {
  const response = await api.post('/coupons/validate', request)
  return response.data
}

/**
 * Redeem a package coupon (grants entitlements directly)
 */
export const redeemPackageCoupon = async (
  request: RedeemPackageCouponRequest
): Promise<RedeemPackageCouponResponse> => {
  const response = await api.post('/coupons/redeem-package', request)
  return response.data
}
