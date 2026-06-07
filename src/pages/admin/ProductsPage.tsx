import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import {
  useProducts,
  useProductFilters,
  useDeleteProduct,
} from '@/features/admin/products/useProducts'
import { useAllCategories } from '@/features/admin/categories/useCategories'
import { CreateProductWizard } from '@/features/admin/products/CreateProductWizard'
import { Search, Plus, Settings, Trash2, ChevronLeft, ChevronRight, Tag } from 'lucide-react'

function formatCurrency(cents: number | null, currency: string | null): string {
  if (cents === null) return 'אין מחיר'
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₪'
  return `${symbol}${(cents / 100).toLocaleString('he-IL')}`
}

export default function ProductsPage(): JSX.Element {
  const navigate = useNavigate()
  const { handleError } = useErrorHandler()
  const { filters, updateFilter, resetFilters } = useProductFilters()
  const { data, isLoading, error } = useProducts(filters)
  const deleteMutation = useDeleteProduct()
  const { data: allCategories } = useAllCategories()

  const [showWizard, setShowWizard] = useState(false)
  const [searchInput, setSearchInput] = useState('')

  const handleSearch = (): void => {
    updateFilter('search', searchInput)
  }

  const handleDelete = async (productId: string, productTitle: string): Promise<void> => {
    if (!confirm(`האם אתה בטוח שברצונך למחוק את המוצר "${productTitle}"?`)) return
    try {
      await deleteMutation.mutateAsync(productId)
    } catch {
      handleError(new Error('שגיאה במחיקת מוצר. ייתכן שיש הזמנות קיימות.'))
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ניהול מוצרים</h1>
          <p className="text-gray-600 mt-1">ניהול מוצרי אבחון, מחירים וקונפיגורציות</p>
        </div>
        <button
          onClick={() => setShowWizard(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          מוצר חדש
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="md:col-span-2">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="חפש מוצר..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                חפש
              </button>
            </div>
          </div>

          <div>
            <select
              value={filters.is_active === undefined ? '' : filters.is_active.toString()}
              onChange={(e) =>
                updateFilter('is_active', e.target.value === '' ? undefined : e.target.value === 'true')
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">כל המוצרים</option>
              <option value="true">פעילים</option>
              <option value="false">לא פעילים</option>
            </select>
          </div>

          <div>
            <select
              value={(filters as Record<string, unknown>).category_id as string || ''}
              onChange={(e) => updateFilter('category_id' as keyof typeof filters, e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">כל הקטגוריות</option>
              {allCategories?.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name?.he ?? String(cat.name)}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={resetFilters}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            איפוס סינון
          </button>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-600">טוען מוצרים...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">שגיאה בטעינת מוצרים</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-gray-600">לא נמצאו מוצרים</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">מוצר</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">מחיר</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">רכישות</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">הרצות</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.items.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => navigate(`/admin/products/${product.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{product.title?.he ?? String(product.title)}</div>
                        <div className="text-sm text-gray-400 font-mono">{product.slug}</div>
                        {(product.categories?.length ?? 0) > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {product.categories?.map((cat) => (
                              <span
                                key={cat.id}
                                className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                              >
                                <Tag className="w-3 h-3" />
                                {cat.name?.he ?? String(cat.name)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatCurrency(product.active_price_cents, product.currency)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{product.total_purchases}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{product.total_runs}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                            product.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {product.is_active ? 'פעיל' : 'לא פעיל'}
                        </span>
                      </td>
                      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/admin/products/${product.id}`)}
                            className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                            title="נהל מוצר"
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleDelete(product.id, product.title?.he ?? String(product.title))
                            }
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="מחיקה"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t flex items-center justify-between">
              <div className="text-sm text-gray-700">
                מציג {(data.page - 1) * data.page_size + 1} עד{' '}
                {Math.min(data.page * data.page_size, data.total)} מתוך {data.total}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateFilter('page', filters.page! - 1)}
                  disabled={!data.has_prev}
                  className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="px-3 py-1 text-sm">
                  עמוד {data.page} / {data.total_pages}
                </span>
                <button
                  onClick={() => updateFilter('page', filters.page! + 1)}
                  disabled={!data.has_next}
                  className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Creation Wizard */}
      <CreateProductWizard isOpen={showWizard} onClose={() => setShowWizard(false)} />
    </div>
  )
}
