import { useState } from 'react'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useToast } from '@/contexts/ToastContext'
import { useDiagnosisRuns, useDiagnosisFilters, useDeleteDiagnosisRun, useRetryDiagnosisRun } from '@/features/admin/diagnosis/useDiagnosis'
import { DiagnosisDetailModal } from '@/features/admin/diagnosis/DiagnosisDetailModal'
import { 
  Search, 
  RefreshCw,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  Loader,
  X
} from 'lucide-react'

export default function DiagnosisPage() {
  const { handleError } = useErrorHandler()
  const toast = useToast()
  const { filters, updateFilter, resetFilters } = useDiagnosisFilters()
  const { data, isLoading, error } = useDiagnosisRuns(filters)
  const deleteMutation = useDeleteDiagnosisRun()
  const retryMutation = useRetryDiagnosisRun()
  
  const [viewingRunId, setViewingRunId] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState('')

  const clearUserFilter = () => {
    updateFilter('user_id', undefined)
  }

  const handleSearch = () => {
    updateFilter('search', searchInput)
  }

  const handleDelete = async (runId: string) => {
    if (!confirm('האם אתה בטוח שברצונך למחוק את האבחון? פעולה זו אינה הפיכה.')) {
      return
    }

    try {
      await deleteMutation.mutateAsync(runId)
    } catch (error) {
      handleError(error)
    }
  }

  const handleRetry = async (runId: string) => {
    if (!confirm('האם להריץ מחדש את האבחון הכושל?')) {
      return
    }

    try {
      await retryMutation.mutateAsync(runId)
      toast.success('האבחון נשלח להרצה מחדש')
    } catch (error) {
      handleError(error)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
      created: { color: 'bg-gray-100 text-gray-800', icon: Clock, label: 'ממתין' },
      processing: { color: 'bg-blue-100 text-blue-800', icon: Loader, label: 'מעבד' },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'הושלם' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'נכשל' },
    }
    
    const config = statusConfig[status] || statusConfig.created
    const Icon = config.icon
    
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    )
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-'
    if (seconds < 60) return `${seconds}ש`
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes}ד ${secs}ש`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('he-IL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ניהול הרצות אבחון</h1>
          <p className="text-gray-600 mt-1">מעקב אחר כל הרצות האבחון במערכת</p>
        </div>
      </div>

      {/* Active Filter Badge */}
      {filters.user_id && (
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg">
          <span className="text-sm">מסנן לפי משתמש מסוים</span>
          <button
            onClick={clearUserFilter}
            className="hover:bg-indigo-100 rounded p-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="חיפוש לפי משתמש או ID..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div>
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilter('status', e.target.value || undefined)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">כל הסטטוסים</option>
              <option value="created">ממתין</option>
              <option value="processing">מעבד</option>
              <option value="completed">הושלם</option>
              <option value="failed">נכשל</option>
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

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-600">טוען הרצות...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">שגיאה בטעינת הרצות</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-gray-600">לא נמצאו הרצות</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">משתמש</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">מוצר</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">סטטוס</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">משך</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">תאריך</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">נתונים</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">פעולות</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.items.map((run) => (
                    <tr key={run.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{run.user_full_name || run.user_email || 'לא ידוע'}</div>
                        {run.user_full_name && run.user_email && (
                          <div className="text-xs text-gray-500">{run.user_email}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{run.product_title}</td>
                      <td className="px-6 py-4">
                        {getStatusBadge(run.status)}
                        {run.failure_reason && (
                          <div className="text-xs text-red-600 mt-1" title={run.failure_reason}>
                            <AlertCircle className="w-3 h-3 inline ml-1" />
                            {run.failure_reason.substring(0, 30)}...
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDuration(run.processing_duration_seconds)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(run.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 text-xs">
                          {run.has_openface && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded" title="יש ניתוח OpenFace">
                              OF
                            </span>
                          )}
                          {run.has_result && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded" title="יש תוצאה">
                              ✓
                            </span>
                          )}
                          {run.llm_calls_count > 0 && (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded" title="קריאות LLM">
                              {run.llm_calls_count}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setViewingRunId(run.id)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            title="צפייה מפורטת"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {run.status === 'failed' && (
                            <button
                              onClick={() => handleRetry(run.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="הרצה מחדש"
                              disabled={retryMutation.isPending}
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(run.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="מחיקה"
                            aria-label="מחק אבחון"
                            disabled={deleteMutation.isPending}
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
                  onClick={() => updateFilter('page', filters.page! - 1)}
                  disabled={!data.has_prev}
                  className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <span className="px-3 py-1 text-sm">עמוד {data.page} / {data.total_pages}</span>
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

      {/* Detail Modal */}
      {viewingRunId && (
        <DiagnosisDetailModal
          runId={viewingRunId}
          isOpen={!!viewingRunId}
          onClose={() => setViewingRunId(null)}
        />
      )}
    </div>
  )
}
