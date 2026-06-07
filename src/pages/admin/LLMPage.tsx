import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, RefreshCw, ChevronLeft, ChevronRight, X, Loader } from 'lucide-react'
import { getLLMErrors, getLLMStats } from '@/api/admin/llm'
import { retryDiagnosisRun } from '@/api/admin/diagnosis'
import type { LLMErrorItem, LLMErrorsFilterParams } from '../../../../shared/contracts/api'

const PERIOD_DAYS = 7

function useLLMStats() {
  return useQuery({
    queryKey: ['admin-llm-stats', PERIOD_DAYS],
    queryFn: () => getLLMStats(PERIOD_DAYS),
  })
}

function useLLMErrors(params: LLMErrorsFilterParams) {
  return useQuery({
    queryKey: ['admin-llm-errors', params],
    queryFn: () => getLLMErrors(params),
  })
}

function useRetryRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: retryDiagnosisRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-llm-errors'] })
      queryClient.invalidateQueries({ queryKey: ['admin-llm-stats'] })
    },
  })
}

// ─── Detail Drawer ────────────────────────────────────────────────────────────

interface DrawerProps {
  item: LLMErrorItem
  onClose: () => void
  onRetry: (runId: string) => void
  isRetrying: boolean
}

function ErrorDrawer({ item, onClose, onRetry, isRetrying }: DrawerProps): JSX.Element {
  const { t } = useTranslation('admin')

  return (
    <div className="fixed inset-0 z-50 flex justify-end" dir="ltr">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-white shadow-2xl overflow-y-auto flex flex-col" dir="rtl">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-semibold">{t('llm.errorDetail')}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-500">{t('llm.step')}: </span>
              <span className="font-medium">{item.step_no ?? t('llm.na')}</span>
            </div>
            <div>
              <span className="text-gray-500">{t('llm.attempt')}: </span>
              <span className="font-medium">{item.attempt ?? t('llm.na')}</span>
            </div>
            <div>
              <span className="text-gray-500">{t('llm.type')}: </span>
              <span className={`font-medium ${item.error_type === 'api_error' ? 'text-red-600' : 'text-yellow-600'}`}>
                {t(`llm.${item.error_type === 'api_error' ? 'apiError' : 'validationFailure'}`)}
              </span>
            </div>
            <div>
              <span className="text-gray-500">{t('llm.diagnosisStatus')}: </span>
              <span className="font-medium">{item.diagnosis_status}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">{t('llm.user')}: </span>
              <span className="font-medium">{item.user_email ?? item.user_id}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">{t('llm.runId')}: </span>
              <code className="text-xs bg-gray-100 px-1 rounded">{item.diagnosis_run_id}</code>
            </div>
          </div>

          {/* Prompt */}
          {item.prompt_text && (
            <div>
              <h3 className="text-sm font-semibold mb-1">{t('llm.prompt')}</h3>
              <pre className="text-xs bg-gray-50 border rounded p-3 whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
                {item.prompt_text}
              </pre>
            </div>
          )}

          {/* Response */}
          {item.response_text && (
            <div>
              <h3 className="text-sm font-semibold mb-1">{t('llm.response')}</h3>
              <pre className="text-xs bg-gray-50 border rounded p-3 whitespace-pre-wrap break-words max-h-72 overflow-y-auto">
                {item.response_text}
              </pre>
            </div>
          )}

          {/* Validation reasons */}
          {item.validation_reasons.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-1">{t('llm.validationReasons')}</h3>
              <ul className="list-disc list-inside text-sm space-y-1 text-yellow-700">
                {item.validation_reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {/* API error detail */}
          {item.error_detail && (
            <div>
              <h3 className="text-sm font-semibold mb-1">{t('llm.errorDetail')}</h3>
              <pre className="text-xs bg-red-50 border border-red-200 rounded p-3 whitespace-pre-wrap break-words max-h-32 overflow-y-auto text-red-800">
                {item.error_detail}
              </pre>
            </div>
          )}
        </div>

        {/* Retry button (only if run is failed) */}
        {item.diagnosis_status === 'failed' && (
          <div className="p-4 border-t sticky bottom-0 bg-white">
            <button
              onClick={() => onRetry(item.diagnosis_run_id)}
              disabled={isRetrying}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 text-sm font-medium"
            >
              <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />
              {isRetrying ? t('llm.retrying') : t('llm.retry')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LLMPage(): JSX.Element {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialRunId = searchParams.get('diagnosis_run_id') ?? undefined
  const [filters, setFilters] = useState<LLMErrorsFilterParams>({
    page: 1,
    page_size: 20,
    diagnosis_run_id: initialRunId,
  })
  const [selectedItem, setSelectedItem] = useState<LLMErrorItem | null>(null)
  const [retryMessage, setRetryMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Sync URL param → filter on navigation (e.g. coming from DiagnosisDetailModal)
  useEffect(() => {
    const runId = searchParams.get('diagnosis_run_id') ?? undefined
    setFilters(prev => ({ ...prev, diagnosis_run_id: runId, page: 1 }))
  }, [searchParams])

  const statsQuery = useLLMStats()
  const errorsQuery = useLLMErrors(filters)
  const retryMutation = useRetryRun()

  const handleRetry = async (runId: string): Promise<void> => {
    try {
      await retryMutation.mutateAsync(runId)
      setRetryMessage({ type: 'success', text: t('llm.retrySuccess') })
      setSelectedItem(null)
    } catch {
      setRetryMessage({ type: 'error', text: t('llm.retryError') })
    }
    setTimeout(() => setRetryMessage(null), 4000)
  }

  const updateFilter = (key: keyof LLMErrorsFilterParams, value: LLMErrorsFilterParams[typeof key]): void => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
    // Keep URL param in sync when clearing the run filter
    if (key === 'diagnosis_run_id' && !value) {
      setSearchParams({}, { replace: true })
    }
  }

  const clearRunFilter = (): void => {
    setSearchParams({}, { replace: true })
    setFilters(prev => ({ ...prev, diagnosis_run_id: undefined, page: 1 }))
  }

  const stats = statsQuery.data

  return (
    <div className="space-y-6" dir="rtl">
      <h1 className="text-2xl font-bold">{t('llm.title')}</h1>

      {/* Toast */}
      {retryMessage && (
        <div className={`p-3 rounded-lg text-sm ${retryMessage.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {retryMessage.text}
        </div>
      )}

      {/* Stats cards */}
      {statsQuery.isLoading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm py-4">
          <Loader className="w-4 h-4 animate-spin" />
          טוען...
        </div>
      ) : statsQuery.isError ? (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-medium">{t('llm.loadError')}</div>
            <div className="text-xs mt-1 text-red-500 font-mono">
              {(statsQuery.error as any)?.response?.status
                ? `HTTP ${(statsQuery.error as any).response.status}: ${JSON.stringify((statsQuery.error as any).response?.data)}`
                : String((statsQuery.error as any)?.message ?? statsQuery.error)}
            </div>
          </div>
        </div>
      ) : stats ? (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-600">{t('llm.stats', { days: stats.period_days })}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label={t('llm.totalCalls')} value={stats.total_calls.toLocaleString()} />
            <StatCard label={t('llm.errors')} value={stats.error_calls.toLocaleString()} highlight="red" />
            <StatCard label={t('llm.validationFailures')} value={stats.validation_failures.toLocaleString()} highlight="yellow" />
            <StatCard label={t('llm.errorRate')} value={`${stats.overall_error_rate_pct.toFixed(1)}%`} highlight={stats.overall_error_rate_pct > 10 ? 'red' : undefined} />
            <StatCard label={t('llm.validationPassRate')} value={`${stats.validation_pass_rate_pct.toFixed(1)}%`} />
            <StatCard label={t('llm.avgLatency')} value={stats.avg_latency_ms !== null ? `${Math.round(stats.avg_latency_ms)} ${t('llm.ms')}` : t('llm.na')} />
            <StatCard label={t('llm.tokensIn')} value={stats.total_tokens_in.toLocaleString()} />
            <StatCard label={t('llm.tokensOut')} value={stats.total_tokens_out.toLocaleString()} />
          </div>

          {/* Per-step breakdown */}
          {stats.per_step.length > 0 && (
            <div className="bg-white rounded-xl border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-2 text-right">{t('llm.step')}</th>
                    <th className="px-4 py-2 text-right">{t('llm.totalCalls')}</th>
                    <th className="px-4 py-2 text-right">{t('llm.errors')}</th>
                    <th className="px-4 py-2 text-right">{t('llm.validationFailures')}</th>
                    <th className="px-4 py-2 text-right">{t('llm.errorRate')}</th>
                    <th className="px-4 py-2 text-right">{t('llm.avgLatency')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats.per_step.map(s => (
                    <tr key={s.step_no} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{s.step_no}</td>
                      <td className="px-4 py-2">{s.total_calls}</td>
                      <td className="px-4 py-2 text-red-600">{s.error_calls}</td>
                      <td className="px-4 py-2 text-yellow-600">{s.validation_failures}</td>
                      <td className="px-4 py-2">{s.error_rate_pct.toFixed(1)}%</td>
                      <td className="px-4 py-2">{s.avg_latency_ms !== null ? `${Math.round(s.avg_latency_ms)} ms` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* Error log */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-600">{t('llm.errorLog')}</h2>

        {/* Active run filter badge */}
        {filters.diagnosis_run_id && (
          <div className="flex items-center gap-2 p-2 bg-indigo-50 border border-indigo-200 rounded-lg text-sm">
            <span className="text-indigo-700 font-medium">מסונן לפי אבחון:</span>
            <code className="text-xs bg-indigo-100 px-1.5 py-0.5 rounded text-indigo-900 font-mono">{filters.diagnosis_run_id}</code>
            <button onClick={clearRunFilter} className="p-0.5 hover:bg-indigo-200 rounded ml-auto">
              <X className="w-3.5 h-3.5 text-indigo-600" />
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white"
            value={filters.step_no ?? ''}
            onChange={e => updateFilter('step_no', e.target.value ? Number(e.target.value) : undefined)}
          >
            <option value="">{t('llm.allSteps')}</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
              <option key={n} value={n}>{t('llm.step')} {n}</option>
            ))}
          </select>

          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white"
            value={filters.error_type ?? ''}
            onChange={e => updateFilter('error_type', (e.target.value as LLMErrorsFilterParams['error_type']) || undefined)}
          >
            <option value="">{t('llm.allTypes')}</option>
            <option value="api_error">{t('llm.apiError')}</option>
            <option value="validation_failure">{t('llm.validationFailure')}</option>
          </select>

          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-llm-errors'] })}
            className="flex items-center gap-1 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Table */}
        {errorsQuery.isLoading ? (
          <div className="flex items-center justify-center gap-2 text-gray-400 text-sm py-8">
            <Loader className="w-4 h-4 animate-spin" />
            טוען...
          </div>
        ) : errorsQuery.isError ? (
          <div className="flex items-center gap-2 text-red-600 text-sm py-4">
            <AlertCircle className="w-4 h-4" />
            {t('llm.loadError')}
          </div>
        ) : errorsQuery.data?.items.length === 0 ? (
          <div className="text-gray-400 text-sm py-8 text-center">{t('llm.noErrors')}</div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2 text-right">{t('llm.step')}</th>
                  <th className="px-4 py-2 text-right">{t('llm.attempt')}</th>
                  <th className="px-4 py-2 text-right">{t('llm.type')}</th>
                  <th className="px-4 py-2 text-right">{t('llm.user')}</th>
                  <th className="px-4 py-2 text-right">{t('llm.reason')}</th>
                  <th className="px-4 py-2 text-right">{t('llm.date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {errorsQuery.data?.items.map(item => (
                  <tr
                    key={item.llm_call_id}
                    className="hover:bg-blue-50 cursor-pointer"
                    onClick={() => setSelectedItem(item)}
                  >
                    <td className="px-4 py-2 font-medium">{item.step_no ?? '—'}</td>
                    <td className="px-4 py-2">{item.attempt ?? '—'}</td>
                    <td className="px-4 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.error_type === 'api_error'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {t(item.error_type === 'api_error' ? 'llm.apiError' : 'llm.validationFailure')}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600 max-w-[12rem] truncate">{item.user_email ?? item.user_id}</td>
                    <td className="px-4 py-2 text-gray-600 max-w-[18rem] truncate">
                      {item.validation_reasons[0] ?? item.error_detail ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-gray-500 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString('he-IL')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {errorsQuery.data && errorsQuery.data.total_pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50 text-sm">
                <button
                  disabled={!errorsQuery.data.has_prev}
                  onClick={() => setFilters(p => ({ ...p, page: (p.page ?? 1) - 1 }))}
                  className="flex items-center gap-1 px-3 py-1 rounded border disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-gray-600">
                  {filters.page} / {errorsQuery.data.total_pages}
                </span>
                <button
                  disabled={!errorsQuery.data.has_next}
                  onClick={() => setFilters(p => ({ ...p, page: (p.page ?? 1) + 1 }))}
                  className="flex items-center gap-1 px-3 py-1 rounded border disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Detail drawer */}
      {selectedItem && (
        <ErrorDrawer
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onRetry={handleRetry}
          isRetrying={retryMutation.isPending}
        />
      )}
    </div>
  )
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  highlight?: 'red' | 'yellow'
}

function StatCard({ label, value, highlight }: StatCardProps): JSX.Element {
  const valueColor = highlight === 'red' ? 'text-red-600' : highlight === 'yellow' ? 'text-yellow-600' : 'text-gray-900'
  return (
    <div className="bg-white rounded-xl border p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
    </div>
  )
}
