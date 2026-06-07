/**
 * Orders management page - displays all orders with filters
 */
import { useState } from 'react';
import { useErrorHandler } from '@/hooks/useErrorHandler';
import { useToast } from '@/contexts/ToastContext';
import { 
  Eye, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Search,
  RotateCcw,
  X
} from 'lucide-react';
import { useOrders, useOrderFilters, useRefundOrder } from '../../features/admin/orders/useOrders';
import { OrderDetailModal } from '../../features/admin/orders/OrderDetailModal';
import { type OrderListItem } from '../../api/admin/orders';

export function OrdersPage() {
  const { handleError } = useErrorHandler();
  const toast = useToast();
  const { filters, page, setPage, status, setStatus, search, setSearch, userId, setUserId } = useOrderFilters();
  const { data, isLoading, error } = useOrders(filters);
  const refundMutation = useRefundOrder();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const handleRefund = async (orderId: string) => {
    if (!confirm('האם אתה בטוח שברצונך להחזיר כספית הזמנה זו? פעולה זו תבטל את כל ההרשאות.')) {
      return;
    }

    try {
      await refundMutation.mutateAsync(orderId);
      toast.success('הזמנה הוחזרה בהצלחה');
    } catch (error: unknown) {
      handleError(error);
    }
  };

  const getStatusBadge = (orderStatus: string) => {
    const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'ממתין' },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'הושלם' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'נכשל' },
      refunded: { color: 'bg-gray-100 text-gray-800', icon: RotateCcw, label: 'הוחזר' },
    };

    const config = statusConfig[orderStatus] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    );
  };

  const formatCurrency = (cents: number, currency: string) => {
    const amount = cents / 100;
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('he-IL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">ניהול הזמנות</h1>
        <p className="text-gray-600">ניהול הזמנות לקוחות ותשלומים</p>
      </div>

      {/* Active Filter Badge */}
      {userId && (
        <div className="mb-4">
          <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg">
            <span className="text-sm">מסנן לפי משתמש מסוים</span>
            <button
              onClick={() => setUserId('')}
              className="hover:bg-indigo-100 rounded p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Status filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">כל הסטטוסים</option>
              <option value="pending">ממתין</option>
              <option value="completed">הושלם</option>
              <option value="failed">נכשל</option>
              <option value="refunded">הוחזר</option>
            </select>
          </div>

          {/* Search */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">חיפוש</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="חיפוש לפי אימייל או שם משתמש..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Orders table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading && (
          <div className="p-8 text-center text-gray-500">טוען הזמנות...</div>
        )}

        {error && (
          <div className="p-8 text-center text-red-600">
            שגיאה בטעינת הזמנות: {error.message}
          </div>
        )}

        {data && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      מזהה הזמנה
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      משתמש
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      סטטוס
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      תשלום
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      סכום
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      פריטים
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      נוצר
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      פעולות
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                        לא נמצאו הזמנות
                      </td>
                    </tr>
                  ) : (
                    data.items.map((order: OrderListItem) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-mono text-gray-600">
                            {order.id.slice(0, 8)}...
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <div className="font-medium text-gray-900">
                              {order.user_full_name || order.user_email || 'לא ידוע'}
                            </div>
                            {order.user_full_name && order.user_email && (
                              <div className="text-gray-500">{order.user_email}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(order.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {order.payment_status ? (
                            <span className="text-sm text-gray-600">{order.payment_status}</span>
                          ) : (
                            <span className="text-sm text-gray-400">אין תשלום</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-semibold text-gray-900">
                            {formatCurrency(order.total_amount_cents, order.currency)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">{order.items_count} פריט(ים)</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">{formatDate(order.created_at)}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setSelectedOrderId(order.id)}
                              className="text-blue-600 hover:text-blue-900"
                              title="צפה בפרטים"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {order.status === 'completed' && (
                              <button
                                onClick={() => handleRefund(order.id)}
                                className="text-orange-600 hover:text-orange-900"
                                title="החזר כספי"
                                disabled={refundMutation.isPending}
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data.total_pages > 1 && (
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  מציג עמוד {data.page} מתוך {data.total_pages} ({data.total} הזמנות בסך הכל)
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={!data.has_prev}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    הקודם
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={!data.has_next}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    הבא
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Order detail modal */}
      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </div>
  );
}
