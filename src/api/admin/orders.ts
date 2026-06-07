/**
 * Admin API client for Orders and Payments management
 */

import adminApi from './client';

// ============ Interfaces ============

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string;
  quantity: number;
  unit_amount_cents: number;
}

export interface Payment {
  id: string;
  order_id: string;
  provider: string;
  provider_payment_id: string | null;
  status: string;
  amount_cents: number;
  currency: string;
  created_at: string;
}

export interface Entitlement {
  id: string;
  user_id: string;
  product_id: string;
  product_title: string;
  order_item_id: string | null;
  granted_at: string;
  revoked_at: string | null;
}

export interface OrderListItem {
  id: string;
  user_id: string;
  user_email: string | null;
  user_full_name: string | null;
  status: string;
  total_amount_cents: number;
  currency: string;
  created_at: string;
  items_count: number;
  payment_status: string | null;
}

export interface OrderDetail {
  id: string;
  user_id: string;
  user_email: string | null;
  user_full_name: string | null;
  status: string;
  total_amount_cents: number;
  currency: string;
  idempotency_key: string | null;
  created_at: string;
  items: OrderItem[];
  payments: Payment[];
  entitlements: Entitlement[];
}

export interface OrdersListResponse {
  items: OrderListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaymentListItem {
  id: string;
  order_id: string;
  user_email: string | null;
  provider: string;
  provider_payment_id: string | null;
  status: string;
  amount_cents: number;
  currency: string;
  created_at: string;
}

export interface PaymentsListResponse {
  items: PaymentListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface EntitlementListItem {
  id: string;
  user_id: string;
  user_email: string | null;
  user_full_name: string | null;
  product_id: string;
  product_title: string;
  order_item_id: string;
  granted_at: string;
  revoked_at: string | null;
  is_active: boolean;
}

export interface EntitlementsListResponse {
  items: EntitlementListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface OrderStats {
  total_orders: number;
  by_status: Record<string, number>;
  total_revenue_cents: number;
  pending_orders: number;
  failed_orders_last_24h: number;
  avg_order_value_cents: number | null;
}

export interface CreateEntitlementRequest {
  user_id: string;
  product_id: string;
}

// ============ API Functions ============

export const getOrders = async (params?: {
  page?: number;
  page_size?: number;
  status?: string;
  user_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}): Promise<OrdersListResponse> => {
  const response = await adminApi.get('/orders', { params });
  return response.data;
};

export const getOrder = async (orderId: string): Promise<OrderDetail> => {
  const response = await adminApi.get(`/orders/${orderId}`);
  return response.data;
};

export const getOrderStats = async (): Promise<OrderStats> => {
  const response = await adminApi.get('/orders/stats');
  return response.data;
};

export const getPayments = async (params?: {
  page?: number;
  page_size?: number;
  status?: string;
  provider?: string;
  date_from?: string;
  date_to?: string;
}): Promise<PaymentsListResponse> => {
  const response = await adminApi.get('/orders/payments/all', { params });
  return response.data;
};

export const getEntitlements = async (params?: {
  page?: number;
  page_size?: number;
  user_id?: string;
  product_id?: string;
  is_active?: boolean;
  is_used?: boolean;
}): Promise<EntitlementsListResponse> => {
  const response = await adminApi.get('/orders/entitlements/all', { params });
  return response.data;
};

export const createEntitlement = async (
  request: CreateEntitlementRequest
): Promise<Entitlement> => {
  const response = await adminApi.post('/orders/entitlements', request);
  return response.data;
};

export const revokeEntitlement = async (entitlementId: string): Promise<void> => {
  await adminApi.post(`/orders/entitlements/${entitlementId}/revoke`);
};

export const refundOrder = async (orderId: string): Promise<{ message: string; entitlements_revoked: number }> => {
  const response = await adminApi.post(`/orders/${orderId}/refund`);
  return response.data;
};
