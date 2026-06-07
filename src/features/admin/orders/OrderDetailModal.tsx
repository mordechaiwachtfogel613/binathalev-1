/**
 * Order detail modal - displays complete order information with payments and entitlements
 */
import { X, DollarSign, Package, Gift, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useOrder } from './useOrders';
import { type OrderItem, type Payment, type Entitlement } from '../../../api/admin/orders';

interface OrderDetailModalProps {
  orderId: string;
  onClose: () => void;
}

export function OrderDetailModal({ orderId, onClose }: OrderDetailModalProps) {
  const { data: order, isLoading, error } = useOrder(orderId);

  const formatCurrency = (cents: number, currency: string) => {
    const amount = cents / 100;
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('he-IL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: any }> = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle },
      succeeded: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="w-3 h-3" />
        {status}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">פרטי הזמנה</h2>
            {order && (
              <p className="text-sm text-gray-500 font-mono mt-1">{order.id}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isLoading && (
            <div className="text-center py-8 text-gray-500">טוען פרטי הזמנה...</div>
          )}

          {error && (
            <div className="text-center py-8 text-red-600">
              שגיאה בטעינת הזמנה: {error.message}
            </div>
          )}

          {order && (
            <div className="space-y-6">
              {/* Overview section */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">סקירת הזמנה</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">לקוח</p>
                    <p className="text-sm font-medium text-gray-900">
                      {order.user_full_name || order.user_email || 'לא ידוע'}
                    </p>
                    {order.user_full_name && order.user_email && (
                      <p className="text-sm text-gray-600">{order.user_email}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">סטטוס</p>
                    <div className="mt-1">{getStatusBadge(order.status)}</div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">סכום כולל</p>
                    <p className="text-lg font-bold text-gray-900">
                      {formatCurrency(order.total_amount_cents, order.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">תאריך יצירה</p>
                    <p className="text-sm text-gray-900">{formatDate(order.created_at)}</p>
                  </div>
                  {order.idempotency_key && (
                    <div>
                      <p className="text-sm text-gray-500">מזהה ייחודיות</p>
                      <p className="text-sm font-mono text-gray-600">{order.idempotency_key}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Order items */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  פריטי הזמנה ({order.items.length})
                </h3>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          מוצר
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          כמות
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          מחיר יחידה
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          סה"כ
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {order.items.map((item: OrderItem) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 text-sm text-gray-900">{item.product_title}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-600">{item.quantity}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-600">
                            {formatCurrency(item.unit_amount_cents, order.currency)}
                          </td>
                          <td className="px-4 py-3 text-sm text-right font-semibold text-gray-900">
                            {formatCurrency(item.unit_amount_cents * item.quantity, order.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payments */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  תשלומים ({order.payments.length})
                </h3>
                {order.payments.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">לא נרשמו תשלומים</p>
                ) : (
                  <div className="space-y-3">
                    {order.payments.map((payment: Payment) => (
                      <div key={payment.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">ספק</p>
                            <p className="text-sm font-medium text-gray-900">{payment.provider}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">סטטוס</p>
                            <div className="mt-1">{getStatusBadge(payment.status)}</div>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">סכום</p>
                            <p className="text-sm font-semibold text-gray-900">
                              {formatCurrency(payment.amount_cents, payment.currency)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">תאריך יצירה</p>
                            <p className="text-sm text-gray-900">{formatDate(payment.created_at)}</p>
                          </div>
                          {payment.provider_payment_id && (
                            <div className="col-span-2">
                              <p className="text-sm text-gray-500">מזהה תשלום בספק</p>
                              <p className="text-sm font-mono text-gray-600">{payment.provider_payment_id}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Entitlements */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Gift className="w-5 h-5" />
                  הרשאות ({order.entitlements.length})
                </h3>
                {order.entitlements.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">לא הוענקו הרשאות</p>
                ) : (
                  <div className="space-y-3">
                    {order.entitlements.map((entitlement: Entitlement) => (
                      <div key={entitlement.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">מוצר</p>
                            <p className="text-sm font-medium text-gray-900">{entitlement.product_title}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">סטטוס</p>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              entitlement.revoked_at ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                            }`}>
                              {entitlement.revoked_at ? 'בוטל' : 'פעיל'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">הוענק בתאריך</p>
                            <p className="text-sm text-gray-900">{formatDate(entitlement.granted_at)}</p>
                          </div>
                          {entitlement.revoked_at && (
                            <div>
                              <p className="text-sm text-gray-500">בוטל בתאריך</p>
                              <p className="text-sm text-gray-900">{formatDate(entitlement.revoked_at)}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
