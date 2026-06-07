/**
 * Book order API: live cover preview + finalize order with shipping address.
 */
import api from './client'

export interface BookShippingAddressInput {
  recipient_name: string
  phone: string
  city: string
  street: string
  house_number: string
  apartment?: string
  postal_code?: string
  country: string
  delivery_notes?: string
}

export interface BookOrderCreateRequest {
  book_title?: string
  address: BookShippingAddressInput
}

export interface CoverPreviewResponse {
  html: string
  book_title: string
}

export interface BookOrderStatus {
  id: string
  diagnosis_run_id: string
  order_id: string
  provider: string
  provider_order_id: string | null
  status: 'awaiting_approval' | 'pending' | 'printed' | 'shipped' | 'delivered' | 'failed'
  book_title: string | null
  tracking_number: string | null
  tracking_url: string | null
  failure_reason: string | null
  submitted_at: string | null
  printed_at: string | null
  shipped_at: string | null
  delivered_at: string | null
  updated_at: string
}

/**
 * Render a live preview of the printed-book cover for the given product
 * and (optional) user-supplied book title.
 */
export const previewCover = async (
  productId: string,
  bookTitle: string | undefined
): Promise<CoverPreviewResponse> => {
  const response = await api.post('/book-orders/preview-cover', {
    product_id: productId,
    book_title: bookTitle,
  })
  return response.data
}

/**
 * Persist the shipping address + book title for a given diagnosis. Server
 * will trigger BookPod submission either inline (if pipeline is done) or
 * deferred (worker submits when it finishes).
 */
export const createBookOrder = async (
  diagnosisId: string,
  payload: BookOrderCreateRequest
): Promise<BookOrderStatus> => {
  const response = await api.post(
    `/book-orders/by-diagnosis/${diagnosisId}`,
    payload
  )
  return response.data
}

/**
 * Fetch the current status of a book order for a given diagnosis.
 * Used by `BookOrderStatusPage` (with polling).
 */
export const getBookOrderByDiagnosis = async (
  diagnosisId: string
): Promise<BookOrderStatus | null> => {
  try {
    const response = await api.get(`/book-orders/by-diagnosis/${diagnosisId}`)
    return response.data
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } }).response?.status
    if (status === 404) return null
    throw err
  }
}
