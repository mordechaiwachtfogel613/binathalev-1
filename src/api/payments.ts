/**
 * Payments API — Nedarim Plus iframe integration.
 *
 * Flow:
 * 1. Client calls `initiateNedarimPayment` to get the iframe URL + a payload
 *    containing per-checkout secrets (Mosad, ApiValid, Param2 token).
 * 2. Client mounts the iframe and `postMessage`s the payload to start the charge.
 * 3. Iframe replies with TransactionResponse via postMessage.
 * 4. Client navigates to PaymentSuccessPage which polls `getPaymentStatus`
 *    until the server-side webhook flips the order to PAID.
 */
import api from './client'

// ---- Initiate -------------------------------------------------------------

export interface NedarimInitiateRequest {
  order_id: string
  /** 1–12. Must be 1 for non-ILS currencies; the server enforces this. */
  tashlumim?: number
}

/** Shape of the payload posted into the Nedarim iframe via FinishTransaction2. */
export interface NedarimIframePayload {
  Mosad: string
  ApiValid: string
  PaymentType: string
  Amount: string
  Tashlumim: string
  Currency: string
  FirstName: string
  LastName: string
  Mail: string
  Phone: string
  Zeout: string
  Comment: string
  Param2: string
  Groupe: string
  /** Server short-circuit when total = 0; iframe is skipped entirely. */
  free_order?: boolean
  [extra: string]: string | boolean | undefined
}

export interface NedarimInitiateResponse {
  iframe_url: string
  payload: NedarimIframePayload
  order_id: string
  payment_id: string
  amount_cents: number
  currency: string
  tashlumim: number
}

export const initiateNedarimPayment = async (
  request: NedarimInitiateRequest,
  guestToken?: string | null,
): Promise<NedarimInitiateResponse> => {
  const response = await api.post<NedarimInitiateResponse>('/payments/initiate', request, {
    headers: guestToken ? { 'X-Guest-Token': guestToken } : undefined,
  })
  return response.data
}

// ---- Status polling -------------------------------------------------------

export interface PaymentStatus {
  order_id: string
  status: string
  payment_id: string | null
}

export const getPaymentStatus = async (
  orderId: string,
  guestToken?: string | null,
): Promise<PaymentStatus> => {
  const response = await api.get<PaymentStatus>(`/payments/${orderId}/status`, {
    headers: guestToken ? { 'X-Guest-Token': guestToken } : undefined,
  })
  return response.data
}

// ---- Dev-only mock --------------------------------------------------------

export const mockConfirmPayment = async (
  orderId: string,
): Promise<{ message: string; order_id: string }> => {
  const response = await api.post<{ message: string; order_id: string }>(
    `/payments/mock-confirm/${orderId}`,
  )
  return response.data
}
