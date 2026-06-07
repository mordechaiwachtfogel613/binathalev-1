/**
 * Orders API
 */
import api from './client'

export interface CreateOrderRequest {
  product_id: string
  quantity?: number
  idempotency_key?: string
  coupon_codes?: string[]
}

export interface OrderItem {
  id: string
  product_id: string
  product_title: string
  unit_amount_cents: number
  qty: number
}

export interface Order {
  id: string
  status: string
  currency: string
  total_amount_cents: number
  discount_amount_cents: number
  applied_coupon_codes: string[] | null
  items: OrderItem[]
  created_at: string
}

export interface OrderShippingAddress {
  id: string
  order_id: string
  recipient_name: string
  phone: string
  city: string
  street: string
  house_number: string
  apartment: string | null
  postal_code: string | null
  country: string
  delivery_notes: string | null
  created_at: string
  updated_at: string
}

export interface UpsertOrderShippingAddressRequest {
  recipient_name: string
  phone: string
  city: string
  street: string
  house_number: string
  apartment?: string
  postal_code?: string
  country?: string
  delivery_notes?: string
}

/**
 * Create a new order
 */
export const createOrder = async (request: CreateOrderRequest): Promise<Order> => {
  const response = await api.post('/orders', request)
  return response.data
}

/**
 * Get order by ID
 */
export const getOrder = async (orderId: string): Promise<Order> => {
  const response = await api.get(`/orders/${orderId}`)
  return response.data
}

/**
 * Get all orders for current user
 */
export const getMyOrders = async (): Promise<Order[]> => {
  const response = await api.get('/orders')
  return response.data
}

export const getOrderShippingAddress = async (
  orderId: string
): Promise<OrderShippingAddress | null> => {
  try {
    const response = await api.get(`/orders/${orderId}/shipping-address`)
    return response.data
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } }).response?.status
    if (status === 404) {
      return null
    }
    throw err
  }
}

export const upsertOrderShippingAddress = async (
  orderId: string,
  request: UpsertOrderShippingAddressRequest
): Promise<OrderShippingAddress> => {
  const response = await api.post(`/orders/${orderId}/shipping-address`, request)
  return response.data
}
