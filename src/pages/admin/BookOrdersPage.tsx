import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, Eye, FileSearch, RefreshCcw, Search, Truck, X } from 'lucide-react'

import {
  approveBookOrder,
  getBookOrder,
  getBookOrderPreview,
  getBookOrders,
  retryBookOrder,
  type AdminBookOrderDetail,
} from '@/api/admin/bookOrders'

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    awaiting_approval: 'ממתין לאישור',
    pending: 'ממתין',
    printed: 'הודפס',
    shipped: 'נשלח',
    delivered: 'נמסר',
    failed: 'נכשל',
  }
  return labels[status] ?? status
}

function getStatusBadgeClass(status: string): string {
  const classes: Record<string, string> = {
    awaiting_approval: 'bg-amber-100 text-amber-800',
    pending: 'bg-blue-100 text-blue-800',
    printed: 'bg-indigo-100 text-indigo-800',
    shipped: 'bg-cyan-100 text-cyan-800',
    delivered: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
  }
  return classes[status] ?? 'bg-gray-100 text-gray-800'
}

function formatDate(value: string | null): string {
  if (!value) {
    return '-'
  }
  return new Date(value).toLocaleString('he-IL')
}

export default function BookOrdersPage(): JSX.Element {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [approveError, setApproveError] = useState<string | null>(null)

  // Auto-open preview when arriving with ?focus=<book_order_id> (from admin email)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const focus = params.get('focus')
    if (focus) {
      setPreviewId(focus)
    }
  }, [])

  const listQuery = useQuery({
    queryKey: ['admin', 'book-orders', { page, status, search }],
    queryFn: () =>
      getBookOrders({
        page,
        page_size: 20,
        status: status || undefined,
        search: search || undefined,
      }),
  })

  const detailQuery = useQuery({
    queryKey: ['admin', 'book-orders', 'detail', selectedId],
    queryFn: () => getBookOrder(selectedId!),
    enabled: !!selectedId,
  })

  const previewQuery = useQuery({
    queryKey: ['admin', 'book-orders', 'preview', previewId],
    queryFn: () => getBookOrderPreview(previewId!),
    enabled: !!previewId,
  })

  const retryMutation = useMutation({
    mutationFn: (bookOrderId: string) => retryBookOrder(bookOrderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'book-orders'] })
    },
  })

  const approveMutation = useMutation({
    mutationFn: (bookOrderId: string) => approveBookOrder(bookOrderId),
    onSuccess: () => {
      setApproveError(null)
      setPreviewId(null)
      queryClient.invalidateQueries({ queryKey: ['admin', 'book-orders'] })
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setApproveError(detail || 'שגיאה באישור הספר')
    },
  })

  const selected: AdminBookOrderDetail | undefined = detailQuery.data
  const preview = previewQuery.data
  const previewItem = listQuery.data?.items.find((i) => i.id === previewId)

  return (
    <div className="p-6" dir="rtl">
      <div className="mb-6 flex items-center gap-2">
        <Truck className="w-6 h-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900">הזמנות ספרים</h1>
      </div>

      <div className="bg-white p-4 rounded-lg shadow mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סטטוס</label>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="">הכל</option>
            <option value="awaiting_approval">ממתין לאישור</option>
            <option value="pending">ממתין</option>
            <option value="printed">הודפס</option>
            <option value="shipped">נשלח</option>
            <option value="delivered">נמסר</option>
            <option value="failed">נכשל</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">חיפוש</label>
          <div className="relative">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="אימייל / ספק / מספר מעקב"
              className="w-full border border-gray-300 rounded-lg ps-3 pe-10 py-2"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {listQuery.isLoading && <div className="p-8 text-center text-gray-500">טוען הזמנות...</div>}
        {listQuery.error && <div className="p-8 text-center text-red-600">שגיאה בטעינת הזמנות ספרים</div>}

        {listQuery.data && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">הזמנה</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">לקוח</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">מעקב</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">עודכן</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {listQuery.data.items.length === 0 && (
                    <tr>
                      <td className="px-4 py-8 text-center text-gray-500" colSpan={6}>
                        אין הזמנות ספרים להצגה
                      </td>
                    </tr>
                  )}
                  {listQuery.data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="text-xs font-mono text-gray-600">{item.id.slice(0, 8)}...</div>
                        <div className="text-xs text-gray-500">{item.book_title || item.product_title}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        <div>{item.user_full_name || item.user_email || '-'}</div>
                        {item.city && (
                          <div className="text-xs text-gray-500">
                            {item.city}, {item.country || ''}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(item.status)}`}
                        >
                          {getStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.tracking_number || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(item.updated_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {item.status === 'awaiting_approval' && (
                            <button
                              onClick={() => {
                                setApproveError(null)
                                setPreviewId(item.id)
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-md"
                              title="תצוגה מקדימה ואישור"
                            >
                              <FileSearch className="w-4 h-4" />
                              <span>תצוגה ואישור</span>
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedId(item.id)}
                            className="text-blue-600 hover:text-blue-700"
                            title="פרטים"
                            aria-label="הצג פרטי הזמנה"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {item.status !== 'awaiting_approval' && (
                            <button
                              onClick={() => retryMutation.mutate(item.id)}
                              className="text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                              title="נסה שוב"
                              aria-label="נסה שוב"
                              disabled={retryMutation.isPending}
                            >
                              <RefreshCcw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                עמוד {listQuery.data.page} מתוך {Math.max(1, listQuery.data.total_pages || 1)}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={!listQuery.data.has_prev}
                  className="px-3 py-1.5 border rounded-md text-sm disabled:opacity-50"
                >
                  הקודם
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!listQuery.data.has_next}
                  className="px-3 py-1.5 border rounded-md text-sm disabled:opacity-50"
                >
                  הבא
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {selected && (
        <div className="mt-6 bg-white border border-gray-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">פרטי הזמנה</h2>
            <button className="text-sm text-gray-500 hover:text-gray-700" onClick={() => setSelectedId(null)}>
              סגור
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-gray-500">סטטוס</div>
              <div className="font-semibold">{getStatusLabel(selected.status)}</div>
            </div>
            <div>
              <div className="text-gray-500">ספק</div>
              <div className="font-semibold">{selected.provider}</div>
            </div>
            <div>
              <div className="text-gray-500">מספר מעקב</div>
              <div className="font-semibold">{selected.tracking_number || '-'}</div>
            </div>
            <div>
              <div className="text-gray-500">כתובת</div>
              <div className="font-semibold">
                {selected.city}, {selected.street} {selected.house_number}
              </div>
            </div>
            <div>
              <div className="text-gray-500">אישור מנהל</div>
              <div className="font-semibold">{selected.approved_at ? formatDate(selected.approved_at) : 'לא אושר'}</div>
            </div>
            <div>
              <div className="text-gray-500">התראת מנהל נשלחה</div>
              <div className="font-semibold">{formatDate(selected.admin_notified_at)}</div>
            </div>
            <div className="md:col-span-2">
              <div className="text-gray-500">שגיאה אחרונה</div>
              <div className="font-semibold text-red-600">{selected.failure_reason || '-'}</div>
            </div>
          </div>

          {selected.tracking_url && (
            <a
              href={selected.tracking_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 text-blue-700 hover:text-blue-800 font-semibold"
            >
              <Truck className="w-4 h-4" />
              פתח מעקב משלוח
            </a>
          )}
        </div>
      )}

      {previewId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !approveMutation.isPending) {
              setPreviewId(null)
              setApproveError(null)
            }
          }}
        >
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col" dir="rtl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <h2 className="text-lg font-bold text-gray-900">
                תצוגה מקדימה לאישור הדפסה
                {previewItem?.book_title && (
                  <span className="text-sm font-normal text-gray-600 ms-2">— {previewItem.book_title}</span>
                )}
              </h2>
              <button
                className="text-gray-500 hover:text-gray-700"
                onClick={() => {
                  if (!approveMutation.isPending) {
                    setPreviewId(null)
                    setApproveError(null)
                  }
                }}
                aria-label="סגור"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5">
              {previewQuery.isLoading && (
                <div className="text-center text-gray-500 py-12">טוען תצוגה מקדימה...</div>
              )}
              {previewQuery.error && (
                <div className="text-center text-red-600 py-12">שגיאה בטעינת התצוגה המקדימה</div>
              )}

              {preview && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">כריכה</h3>
                    <div
                      className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50"
                      style={{ aspectRatio: '15 / 22' }}
                    >
                      <iframe
                        srcDoc={preview.cover_html}
                        title="תצוגה מקדימה של הכריכה"
                        sandbox=""
                        className="w-full h-full bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">תוכן הספר (PDF)</h3>
                    {preview.book_pdf_url ? (
                      <div
                        className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50"
                        style={{ aspectRatio: '15 / 22' }}
                      >
                        <iframe
                          src={preview.book_pdf_url}
                          title="תצוגה מקדימה של תוכן הספר"
                          className="w-full h-full"
                        />
                      </div>
                    ) : (
                      <div className="border border-amber-200 bg-amber-50 text-amber-800 rounded-lg p-4 text-sm">
                        קובץ ה-PDF של הספר עדיין לא זמין. נא לרענן בעוד מספר רגעים.
                      </div>
                    )}
                    {preview.book_pdf_url && (
                      <a
                        href={preview.book_pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-3 text-sm text-blue-700 hover:text-blue-800 font-semibold"
                      >
                        פתח PDF בכרטיסייה חדשה
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 px-5 py-3 flex items-center justify-between gap-3">
              <div className="text-sm text-red-600">{approveError || ''}</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setPreviewId(null)
                    setApproveError(null)
                  }}
                  disabled={approveMutation.isPending}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  ביטול
                </button>
                <button
                  onClick={() => previewId && approveMutation.mutate(previewId)}
                  disabled={approveMutation.isPending || !preview?.book_pdf_url}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-sm font-semibold disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  {approveMutation.isPending ? 'שולח להדפסה...' : 'אשר ושלח להדפסה'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
