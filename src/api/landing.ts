/**
 * Landing page + guest checkout API.
 *
 * Guest token (X-Guest-Token) is stored in sessionStorage keyed by orderId
 * so it survives navigation to the payment success / claim page.
 */
import api from './client'
import type {
  LandingPagePublic,
  GuestCheckoutStartRequest,
  GuestCheckoutStartResponse,
} from '@/../../shared/contracts/api'

export type { LandingPagePublic, GuestCheckoutStartRequest, GuestCheckoutStartResponse }

// -------------------------------------------------------------------------- //
// Session-storage helpers for the guest token                                //
// -------------------------------------------------------------------------- //

const _guestTokenKey = (orderId: string): string => `guest_token_${orderId}`

export function storeGuestToken(orderId: string, token: string, expiresAt: number): void {
  sessionStorage.setItem(
    _guestTokenKey(orderId),
    JSON.stringify({ token, expiresAt }),
  )
}

export function loadGuestToken(orderId: string): string | null {
  const raw = sessionStorage.getItem(_guestTokenKey(orderId))
  if (!raw) return null
  try {
    const { token, expiresAt } = JSON.parse(raw) as { token: string; expiresAt: number }
    if (Date.now() / 1000 > expiresAt) {
      sessionStorage.removeItem(_guestTokenKey(orderId))
      return null
    }
    return token
  } catch {
    return null
  }
}

export function clearGuestToken(orderId: string): void {
  sessionStorage.removeItem(_guestTokenKey(orderId))
}

// -------------------------------------------------------------------------- //
// API calls                                                                   //
// -------------------------------------------------------------------------- //

export const getLandingPage = async (slug: string): Promise<LandingPagePublic> => {
  const response = await api.get<LandingPagePublic>(`/landing/${slug}`)
  return response.data
}

export const startGuestCheckout = async (
  slug: string,
  body: GuestCheckoutStartRequest,
  captchaToken?: string,
): Promise<GuestCheckoutStartResponse> => {
  const response = await api.post<GuestCheckoutStartResponse>(
    `/landing/${slug}/checkout`,
    body,
    captchaToken ? { headers: { 'X-Captcha-Token': captchaToken } } : undefined,
  )
  return response.data
}

/**
 * Fetch the raw HTML of an uploaded landing page.
 * The server returns ``text/html`` directly; this helper returns the raw string.
 */
export const getLandingPageHtml = async (slug: string): Promise<string> => {
  const response = await api.get<string>(`/landing/${slug}/html`, {
    responseType: 'text',
    headers: { Accept: 'text/html' },
  })
  return response.data
}
