import { useState, useEffect } from 'react'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import {
  useCategories,
  useCategoryFilters,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '@/features/admin/categories/useCategories'
import { CategoryItem, I18nField } from '@/api/admin/products'
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Tag,
  CheckCircle,
  XCircle,
} from 'lucide-react'

interface CategoryModalProps {
  category?: CategoryItem
  isOpen: boolean
  onClose: () => void
}

function CategoryModal({ category, isOpen, onClose }: CategoryModalProps) {
  const [formData, setFormData] = useState({
    slug: category?.slug || '',
    name: category?.name || { he: '', en: '' } as I18nField,
    description: category?.description || { he: '', en: '' } as I18nField,
    sort_order: category?.sort_order || 0,
    is_active: category?.is_active ?? true,
  })

  const { handleError } = useErrorHandler()
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()

  useEffect(() => {
    if (category) {
      setFormData({
        slug: category.slug,
        name: category.name,
        description: category.description || { he: '', en: '' },
        sort_order: category.sort_order,
        is_active: category.is_active,
      })
    } else {
      setFormData({
        slug: '',
        name: { he: '', en: '' },
        description: { he: '', en: '' },
        sort_order: 0,
        is_active: true,
      })
    }
  }, [category, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (category) {
        await updateMutation.mutateAsync({
          categoryId: category.id,
          data: {
            slug: formData.slug,
            name: formData.name,
            description: (formData.description.he || formData.description.en) ? formData.description : undefined,
            sort_order: formData.sort_order,
            is_active: formData.is_active,
          },
        })
      } else {
        await createMutation.mutateAsync({
          ...formData,
          description: (formData.description.he || formData.description.en) ? formData.description : undefined,
        })
      }
      onClose()
    } catch (error) {
      handleError(error)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">
            {category ? 'עריכת קטגוריה' : 'קטגוריה חדשה'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Slug (מזהה ייחודי)
            </label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              required
              disabled={!!category}
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              שם הקטגוריה (עברית)
            </label>
            <input
              type="text"
              value={formData.name.he}
              onChange={(e) => setFormData({ ...formData, name: { ...formData.name, he: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category Name (English)
            </label>
            <input
              type="text"
              value={formData.name.en}
              onChange={(e) => setFormData({ ...formData, name: { ...formData.name, en: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              תיאור (עברית)
            </label>
            <textarea
              value={formData.description.he}
              onChange={(e) => setFormData({ ...formData, description: { ...formData.description, he: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (English)
            </label>
            <textarea
              value={formData.description.en}
              onChange={(e) => setFormData({ ...formData, description: { ...formData.description, en: e.target.value } })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              dir="ltr"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                סדר מיון
              </label>
              <input
                type="number"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                סטטוס
              </label>
              <select
                value={formData.is_active.toString()}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="true">פעיל</option>
                <option value="false">לא פעיל</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {createMutation.isPending || updateMutation.isPending ? 'שומר...' : category ? 'עדכן' : 'צור'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              ביטול
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function CategoriesPage() {
  const { handleError } = useErrorHandler()
  const { filters, updateFilter, resetFilters } = useCategoryFilters()
  const { data, isLoading, error } = useCategories(filters)
  const deleteMutation = useDeleteCategory()

  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryItem | undefined>()
  const [searchInput, setSearchInput] = useState('')

  const handleSearch = () => {
    updateFilter('search', searchInput)
  }

  const handleDelete = async (categoryId: string, categoryName: string) => {
    if (!confirm(`האם אתה בטוח שברצונך למחוק את הקטגוריה "${categoryName}"?\nכל השיוכים למוצרים יוסרו.`)) {
      return
    }
    try {
      await deleteMutation.mutateAsync(categoryId)
    } catch (error) {
      handleError(error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ניהול קטגוריות</h1>
          <p className="text-gray-600 mt-1">ניהול קטגוריות לסיווג מוצרי אבחון</p>
        </div>
        <button
          onClick={() => {
            setEditingCategory(undefined)
            setShowModal(true)
          }}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          קטגוריה חדשה
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="חפש קטגוריה..."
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
              onChange={(e) => updateFilter('is_active', e.target.value === '' ? undefined : e.target.value === 'true')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">כל הקטגוריות</option>
              <option value="true">פעילות</option>
              <option value="false">לא פעילות</option>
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

      {/* Categories Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-600">טוען קטגוריות...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">שגיאה בטעינת קטגוריות</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-gray-600">לא נמצאו קטגוריות</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">קטגוריה</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Slug</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">מוצרים</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סדר</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.items.map((category: any) => (
                    <tr key={category.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-gray-400" />
                          <div>
                            <div className="font-medium text-gray-900">{category.name?.he ?? category.name}</div>
                            {category.description?.he && (
                              <div className="text-sm text-gray-500 truncate max-w-xs">{category.description.he}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 font-mono" dir="ltr">{category.slug}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{category.product_count ?? 0}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{category.sort_order}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${
                          category.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {category.is_active ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {category.is_active ? 'פעיל' : 'לא פעיל'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingCategory(category)
                              setShowModal(true)
                            }}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                            title="עריכת קטגוריה"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(category.id, category.name?.he ?? String(category.name))}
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
                מציג {((data.page - 1) * data.page_size) + 1} עד {Math.min(data.page * data.page_size, data.total)} מתוך {data.total}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateFilter('page', (filters.page || 1) - 1)}
                  disabled={!data.has_prev}
                  className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="px-3 py-1 text-sm">עמוד {data.page} / {data.total_pages}</span>
                <button
                  onClick={() => updateFilter('page', (filters.page || 1) + 1)}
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

      {/* Modal */}
      <CategoryModal
        category={editingCategory}
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingCategory(undefined)
        }}
      />
    </div>
  )
}
