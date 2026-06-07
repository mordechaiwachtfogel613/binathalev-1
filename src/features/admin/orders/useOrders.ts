/**
 * React Query hooks for Orders and Payments management
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  getOrders,
  getOrder,
  getOrderStats,
  getPayments,
  getEntitlements,
  createEntitlement,
  revokeEntitlement,
  refundOrder,
  type OrdersListResponse,
  type OrderDetail,
  type OrderStats,
  type PaymentsListResponse,
  type EntitlementsListResponse,
  type CreateEntitlementRequest,
} from '../../../api/admin/orders';

// ============ Query Hooks ============

export const useOrders = (filters: {
  page?: number;
  page_size?: number;
  status?: string;
  user_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}) => {
  return useQuery<OrdersListResponse>({
    queryKey: ['admin', 'orders', filters],
    queryFn: () => getOrders(filters),
  });
};

export const useOrder = (orderId: string | null) => {
  return useQuery<OrderDetail>({
    queryKey: ['admin', 'orders', orderId],
    queryFn: () => getOrder(orderId!),
    enabled: !!orderId,
  });
};

export const useOrderStats = () => {
  return useQuery<OrderStats>({
    queryKey: ['admin', 'orders', 'stats'],
    queryFn: getOrderStats,
  });
};

export const usePayments = (filters: {
  page?: number;
  page_size?: number;
  status?: string;
  provider?: string;
  date_from?: string;
  date_to?: string;
}) => {
  return useQuery<PaymentsListResponse>({
    queryKey: ['admin', 'payments', filters],
    queryFn: () => getPayments(filters),
  });
};

export const useEntitlements = (filters: {
  page?: number;
  page_size?: number;
  user_id?: string;
  product_id?: string;
  is_active?: boolean;
}) => {
  return useQuery<EntitlementsListResponse>({
    queryKey: ['admin', 'entitlements', filters],
    queryFn: () => getEntitlements(filters),
  });
};

// ============ Mutation Hooks ============

export const useCreateEntitlement = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateEntitlementRequest) => createEntitlement(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'entitlements'] });
    },
  });
};

export const useRevokeEntitlement = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entitlementId: string) => revokeEntitlement(entitlementId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'entitlements'] });
    },
  });
};

export const useRefundOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderId: string) => refundOrder(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'entitlements'] });
    },
  });
};

// ============ Filter State Hook ============

export const useOrderFilters = () => {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<string>('');
  const [search, setSearch] = useState('');
  const [userId, setUserId] = useState<string>('');

  // Initialize from URL params
  useEffect(() => {
    const userIdParam = searchParams.get('user_id');
    if (userIdParam) {
      setUserId(userIdParam);
    }
  }, [searchParams]);

  return {
    filters: {
      page,
      page_size: pageSize,
      status: status || undefined,
      search: search || undefined,
      user_id: userId || undefined,
    },
    page,
    setPage,
    pageSize,
    setPageSize,
    status,
    setStatus,
    search,
    setSearch,
    userId,
    setUserId,
  };
};

export const usePaymentFilters = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [status, setStatus] = useState<string>('');
  const [provider, setProvider] = useState<string>('');

  return {
    filters: {
      page,
      page_size: pageSize,
      status: status || undefined,
      provider: provider || undefined,
    },
    page,
    setPage,
    pageSize,
    setPageSize,
    status,
    setStatus,
    provider,
    setProvider,
  };
};

export const useEntitlementFilters = () => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [isActive, setIsActive] = useState<boolean | undefined>(undefined);

  return {
    filters: {
      page,
      page_size: pageSize,
      is_active: isActive,
    },
    page,
    setPage,
    pageSize,
    setPageSize,
    isActive,
    setIsActive,
  };
};
