/**
 * Admin API client for book fulfillment orders.
 */

import adminApi from './client'

export interface AdminBookOrderListItem {
  id: string
  diagnosis_run_id: string
  order_id: string
  user_id: string
  user_email: string | null
  user_full_name: string | null
  product_id: string
  product_title: string
  book_title: string | null
  status: string
  provider: string
  provider_order_id: string | null
  tracking_number: string | null
  tracking_url: string | null
  retry_count: number
  submitted_at: string | null
  admin_notified_at: string | null
  approved_at: string | null
  printed_at: string | null
  shipped_at: string | null
  delivered_at: string | null
  failure_reason: string | null
  recipient_name: string | null
  city: string | null
  country: string | null
  created_at: string
  updated_at: string
}

export interface AdminBookOrderDetail {
  id: string
  diagnosis_run_id: string
  order_id: string
  user_id: string
  user_email: string | null
  user_full_name: string | null
  product_id: string
  product_title: string
  book_title: string | null
  status: string
  provider: string
  provider_order_id: string | null
  tracking_number: string | null
  tracking_url: string | null
  retry_count: number
  failure_reason: string | null
  provider_request_json: Record<string, unknown> | null
  provider_response_json: Record<string, unknown> | null
  last_webhook_json: Record<string, unknown> | null
  submitted_at: string | null
  admin_notified_at: string | null
  approved_at: string | null
  approved_by: string | null
  printed_at: string | null
  shipped_at: string | null
  delivered_at: string | null
  created_at: string
  updated_at: string
  shipping_address_id: string
  recipient_name: string
  phone: string
  city: string
  street: string
  house_number: string
  apartment: string | null
  postal_code: string | null
  country: string
  delivery_notes: string | null
}

export interface AdminBookOrdersListResponse {
  items: AdminBookOrderListItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface RetryBookOrderResponse {
  message: string
  book_order: AdminBookOrderDetail
}

export interface ApproveBookOrderResponse {
  message: string
  book_order: AdminBookOrderDetail
}

export interface BookOrderPreviewResponse {
  book_order_id: string
  diagnosis_run_id: string
  book_title: string | null
  cover_html: string
  book_pdf_url: string | null
  presigned_url_expires_in: number
}

export const getBookOrders = async (params?: {
  page?: number
  page_size?: number
  status?: string
  user_id?: string
  search?: string
  date_from?: string
  date_to?: string
}): Promise<AdminBookOrdersListResponse> => {
  const response = await adminApi.get('/book-orders', { params })
  return response.data
}

export const getBookOrder = async (bookOrderId: string): Promise<AdminBookOrderDetail> => {
  const response = await adminApi.get(`/book-orders/${bookOrderId}`)
  return response.data
}

export const retryBookOrder = async (bookOrderId: string): Promise<RetryBookOrderResponse> => {
  const response = await adminApi.post(`/book-orders/${bookOrderId}/retry`)
  return response.data
}

export const approveBookOrder = async (bookOrderId: string): Promise<ApproveBookOrderResponse> => {
  const response = await adminApi.post(`/book-orders/${bookOrderId}/approve`)
  return response.data
}

export const getBookOrderPreview = async (bookOrderId: string): Promise<BookOrderPreviewResponse> => {
  const response = await adminApi.get(`/book-orders/${bookOrderId}/preview`)
  return response.data
}
