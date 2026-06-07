import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useUsers, useUserFilters, useUpdateUser, useDeleteUser, useSyncCognitoNames } from '@/features/admin/users/useUsers'
import { USER_ROLES, UserListItem } from '@/api/admin/users'
import { 
  Search, 
  Edit2, 
  Trash2, 
  X,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  PlayCircle,
  ExternalLink,
} from 'lucide-react'

interface EditUserModalProps {
  user: UserListItem
  isOpen: boolean
  onClose: () => void
}

function EditUserModal({ user, isOpen, onClose }: EditUserModalProps) {
  const [fullName, setFullName] = useState(user.full_name || '')
  const [role, setRole] = useState(user.role)
  const { handleError } = useErrorHandler()
  const updateMutation = useUpdateUser()

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      await updateMutation.mutateAsync({
        userId: user.id,
        data: {
          full_name: fullName,
          role: role,
        },
      })
      onClose()
    } catch (error) {
      handleError(error)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">עריכת משתמש</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              אימייל
            </label>
            <input
              type="text"
              value={user.email || 'אין'}
              disabled
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              שם מלא
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              placeholder="הזן שם מלא"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              תפקיד
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              {USER_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {updateMutation.isPending ? 'שומר...' : 'שמור'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
            >
              ביטול
            </button>
          </div>

          {updateMutation.isError && (
            <div className="text-sm text-red-600 text-center">
              שגיאה בשמירה. נסה שוב.
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { handleError } = useErrorHandler()
  const { filters, updateFilter, resetFilters } = useUserFilters()
  const { data, isLoading, error } = useUsers(filters)
  const deleteMutation = useDeleteUser()
  const syncMutation = useSyncCognitoNames()
  const canDeleteUsers = user?.role === 'super_admin'
  
  const [editingUser, setEditingUser] = useState<UserListItem | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [syncResult, setSyncResult] = useState<string | null>(null)

  const handleSearch = () => {
    updateFilter('search', searchInput)
  }

  const handleSyncNames = async () => {
    setSyncResult(null)
    try {
      const result = await syncMutation.mutateAsync()
      setSyncResult(`סונכרנו ${result.updated} משתמשים ונוספו ${result.created} משתמשים מקוגניטו (מתוך ${result.total_checked} נבדקו, ${result.failed} נכשלו)`)
    } catch (error: unknown) {
      handleError(error)
      setSyncResult('שגיאה בסנכרון שמות מקוגניטו')
    }
  }

  const handleDelete = async (userId: string, userEmail: string) => {
    if (!confirm(`האם אתה בטוח שברצונך למחוק את המשתמש ${userEmail}?`)) {
      return
    }

    try {
      await deleteMutation.mutateAsync(userId)
    } catch (error: unknown) {
      handleError(error)
    }
  }

  const getRoleLabel = (role: string) => {
    return USER_ROLES.find(r => r.value === role)?.label || role
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('he-IL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ניהול משתמשים</h1>
          <p className="text-gray-600 mt-1">ניהול וצפייה בכל משתמשי המערכת</p>
        </div>
        <button
          onClick={handleSyncNames}
          disabled={syncMutation.isPending}
          className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm"
        >
          {syncMutation.isPending ? 'מסנכרן...' : 'סנכרן שמות מקוגניטו'}
        </button>
      </div>
      
      {syncResult && (
        <div className={`p-3 rounded-lg text-sm ${syncMutation.isError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {syncResult}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="חפש לפי שם, אימייל..."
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

          {/* Role Filter */}
          <div>
            <select
              value={filters.role || ''}
              onChange={(e) => updateFilter('role', e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">כל התפקידים</option>
              {USER_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reset */}
          <div className="flex items-center">
            <button
              onClick={resetFilters}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              איפוס סינון
            </button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-600">טוען משתמשים...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">שגיאה בטעינת משתמשים</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-gray-600">לא נמצאו משתמשים</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      משתמש
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      תפקיד
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      <ShoppingBag className="w-4 h-4 inline ml-1" />
                      הזמנות
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      <PlayCircle className="w-4 h-4 inline ml-1" />
                      הרצות
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      תאריך הצטרפות
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                      פעולות
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.items.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">
                            {user.full_name || user.email || 'אין שם'}
                          </div>
                          {user.full_name && user.email && (
                            <div className="text-sm text-gray-500">
                              {user.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`
                          inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                          ${user.role === 'super_admin' ? 'bg-purple-100 text-purple-800' : ''}
                          ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-800' : ''}
                          ${user.role === 'support' ? 'bg-blue-100 text-blue-800' : ''}
                          ${user.role === 'analyst' ? 'bg-green-100 text-green-800' : ''}
                          ${user.role === 'user' ? 'bg-gray-100 text-gray-800' : ''}
                        `}>
                          {getRoleLabel(user.role)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {(user.orders_count ?? 0) > 0 ? (
                          <button
                            onClick={() => navigate(`/admin/orders?user_id=${user.id}`)}
                            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline"
                          >
                            {user.orders_count}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-gray-400">0</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {user.diagnosis_runs_count > 0 ? (
                          <button
                            onClick={() => navigate(`/admin/diagnosis?user_id=${user.id}`)}
                            className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 hover:underline"
                          >
                            {user.diagnosis_runs_count}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-gray-400">0</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(user.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditingUser(user)}
                            className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                            title="עריכה"
                            aria-label="ערוך משתמש"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(user.id, user.email || 'משתמש')}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title={canDeleteUsers ? 'מחיקה' : 'רק מנהל על יכול למחוק משתמשים'}
                            aria-label="מחק משתמש"
                            disabled={deleteMutation.isPending || !canDeleteUsers}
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
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-700">
                מציג {((data.page - 1) * data.page_size) + 1} עד {Math.min(data.page * data.page_size, data.total)} מתוך {data.total} משתמשים
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateFilter('page', filters.page! - 1)}
                  disabled={!data.has_prev}
                  className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="px-3 py-1 text-sm text-gray-700">
                  עמוד {data.page} מתוך {data.total_pages}
                </span>
                <button
                  onClick={() => updateFilter('page', filters.page! + 1)}
                  disabled={!data.has_next}
                  className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
        />
      )}
    </div>
  )
}
