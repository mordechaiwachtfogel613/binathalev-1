import { useDiagnosisRun, useDiagnosisRetryLog } from '@/features/admin/diagnosis/useDiagnosis'
import { JsonViewer } from '@/components/admin/JsonViewer'
import { 
  X, 
  User, 
  Package, 
  Clock, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader,
  Video,
  Brain,
  MessageSquare,
  FileText,
  Download,
  ExternalLink
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface DiagnosisDetailModalProps {
  runId: string
  isOpen: boolean
  onClose: () => void
}

export function DiagnosisDetailModal({ runId, isOpen, onClose }: DiagnosisDetailModalProps) {
  const { data: run, isLoading, error } = useDiagnosisRun(runId)
  const { data: retryLog } = useDiagnosisRetryLog(runId)
  const [activeTab, setActiveTab] = useState<'overview' | 'openface' | 'llm' | 'result' | 'retries'>('overview')
  const navigate = useNavigate()

  const goToLLMErrors = (diagnosisRunId: string): void => {
    onClose()
    navigate(`/admin/llm?diagnosis_run_id=${diagnosisRunId}`)
  }

  if (!isOpen) return null

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('he-IL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-'
    if (seconds < 60) return `${seconds} שניות`
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${minutes} דקות ${secs} שניות`
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'failed': return <XCircle className="w-5 h-5 text-red-600" />
      case 'processing': return <Loader className="w-5 h-5 text-blue-600 animate-spin" />
      default: return <Clock className="w-5 h-5 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
      case 'processing': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">פרטי הרצת אבחון</h2>
            {run && (
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(run.status)}`}>
                {run.status}
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Loader className="w-8 h-8 animate-spin text-indigo-600 mx-auto mb-2" />
                <p className="text-gray-600">טוען נתונים...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-red-600">
                <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                <p>שגיאה בטעינת נתונים</p>
              </div>
            </div>
          ) : !run ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-gray-600">לא נמצא אבחון</p>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="border-b px-6">
                <div className="flex gap-4">
                  {[
                    { id: 'overview', label: 'מידע כללי', icon: FileText },
                    { id: 'openface', label: 'OpenFace', icon: Brain, show: !!run.openface_analysis },
                    { id: 'llm', label: 'LLM Pipeline', icon: MessageSquare, show: run.llm_calls.length > 0 },
                    { id: 'result', label: 'תוצאה סופית', icon: CheckCircle, show: !!run.result },
                    { id: 'retries', label: `נסיונות חוזרים (${retryLog?.length ?? 0})`, icon: AlertCircle, show: !!(retryLog && retryLog.length > 0) },
                  ].map(tab => tab.show !== false && (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium transition-colors ${
                        activeTab === tab.id
                          ? 'border-indigo-600 text-indigo-600'
                          : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">משתמש</h3>
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <div>
                              <p className="font-medium">{run.user_full_name || run.user_email || 'לא ידוע'}</p>
                              {run.user_full_name && run.user_email && (
                                <p className="text-sm text-gray-600">{run.user_email}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">מוצר</h3>
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4 text-gray-400" />
                            <div>
                              <p className="font-medium">{run.product_title}</p>
                              <p className="text-sm text-gray-600">{run.product_slug}</p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">סטטוס</h3>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(run.status)}
                            <span className="font-medium">{run.status}</span>
                          </div>
                          {run.failure_reason && (
                            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                              <p className="text-sm text-red-800">{run.failure_reason}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">תאריך התחלה</h3>
                          <p className="font-medium">{formatDate(run.created_at)}</p>
                        </div>

                        {run.completed_at && (
                          <div>
                            <h3 className="text-sm font-medium text-gray-500 mb-1">תאריך סיום</h3>
                            <p className="font-medium">{formatDate(run.completed_at)}</p>
                          </div>
                        )}

                        {run.processing_duration_seconds && (
                          <div>
                            <h3 className="text-sm font-medium text-gray-500 mb-1">משך עיבוד</h3>
                            <p className="font-medium">{formatDuration(run.processing_duration_seconds)}</p>
                          </div>
                        )}

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">סוג אספקה</h3>
                          <p className="font-medium">{run.requested_delivery}</p>
                        </div>
                      </div>
                    </div>

                    {/* IDs */}
                    <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Run ID:</span>
                          <p className="font-mono text-xs mt-1">{run.id}</p>
                        </div>
                        {run.input_media_id && (
                          <div>
                            <span className="text-gray-500">Input Media ID:</span>
                            <p className="font-mono text-xs mt-1">{run.input_media_id}</p>
                          </div>
                        )}
                        {run.entitlement_id && (
                          <div>
                            <span className="text-gray-500">Entitlement ID:</span>
                            <p className="font-mono text-xs mt-1">{run.entitlement_id}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pipeline Summary */}
                    <div>
                      <h3 className="text-lg font-semibold mb-3">סיכום Pipeline</h3>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <Brain className="w-5 h-5 text-blue-600" />
                            <span className="text-2xl font-bold text-blue-900">
                              {run.openface_analysis ? '✓' : '-'}
                            </span>
                          </div>
                          <p className="text-sm text-blue-800 mt-2">OpenFace</p>
                        </div>

                        <div className="bg-purple-50 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <MessageSquare className="w-5 h-5 text-purple-600" />
                            <span className="text-2xl font-bold text-purple-900">{run.llm_jobs.length}</span>
                          </div>
                          <p className="text-sm text-purple-800 mt-2">LLM Jobs</p>
                        </div>

                        <button
                          onClick={() => run.llm_calls.length > 0 ? goToLLMErrors(run.id) : undefined}
                          disabled={run.llm_calls.length === 0}
                          className="bg-indigo-50 rounded-lg p-4 text-right w-full hover:bg-indigo-100 transition-colors disabled:cursor-default"
                        >
                          <div className="flex items-center justify-between">
                            <MessageSquare className="w-5 h-5 text-indigo-600" />
                            <span className="text-2xl font-bold text-indigo-900">{run.llm_calls.length}</span>
                          </div>
                          <p className="text-sm text-indigo-800 mt-2 flex items-center gap-1">
                            LLM Calls
                            {run.llm_calls.length > 0 && <ExternalLink className="w-3 h-3" />}
                          </p>
                        </button>

                        <div className="bg-green-50 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <span className="text-2xl font-bold text-green-900">
                              {run.result ? '✓' : '-'}
                            </span>
                          </div>
                          <p className="text-sm text-green-800 mt-2">תוצאה</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'openface' && run.openface_analysis && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">גרסה</p>
                        <p className="text-lg font-semibold mt-1">{run.openface_analysis.openface_version}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">מספר פריימים</p>
                        <p className="text-lg font-semibold mt-1">{run.openface_analysis.frame_count}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">זמן עיבוד</p>
                        <p className="text-lg font-semibold mt-1">{run.openface_analysis.processing_ms}ms</p>
                      </div>
                    </div>
                    <JsonViewer data={run.openface_analysis.analysis_data} title="OpenFace Analysis Data" />
                  </div>
                )}

                {activeTab === 'llm' && (
                  <div className="space-y-6">
                    {/* Link to LLM monitoring page */}
                    <div className="flex justify-end">
                      <button
                        onClick={() => goToLLMErrors(run.id)}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-50 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        צפה בשגיאות ב-LLM Monitor
                      </button>
                    </div>

                    {/* LLM Jobs */}
                    {run.llm_jobs.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">LLM Jobs ({run.llm_jobs.length})</h3>
                        <div className="space-y-2">
                          {run.llm_jobs.map((job) => (
                            <div key={job.id} className="border rounded-lg p-4">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{job.job_type}</span>
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(job.status)}`}>
                                    {job.status}
                                  </span>
                                </div>
                                <span className="text-sm text-gray-600">
                                  ניסיון {job.attempt_number}
                                </span>
                              </div>
                              <div className="mt-2 text-xs text-gray-500">
                                <p>נוצר: {formatDate(job.created_at)}</p>
                                <p>עודכן: {formatDate(job.updated_at)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* LLM Calls */}
                    {run.llm_calls.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">LLM Calls ({run.llm_calls.length})</h3>
                        <div className="space-y-3">
                          {run.llm_calls.map((call, index) => (
                            <div key={call.id} className="border rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium">Call #{index + 1}</span>
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(call.status)}`}>
                                    {call.status}
                                  </span>
                                  {'step_no' in call && (call as any).step_no != null && (
                                    <span className="px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-800">
                                      שלב {(call as any).step_no}
                                    </span>
                                  )}
                                  {'attempt' in call && (call as any).attempt != null && (
                                    <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                                      ניסיון {(call as any).attempt}
                                    </span>
                                  )}
                                  {call.status === 'error' && (
                                    <button
                                      onClick={() => goToLLMErrors(run.id)}
                                      className="flex items-center gap-1 px-2 py-1 text-xs text-red-700 border border-red-300 rounded-full hover:bg-red-50"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      פרטי שגיאה
                                    </button>
                                  )}
                                </div>
                                {call.latency_ms && (
                                  <span className="text-sm text-gray-600">{call.latency_ms}ms</span>
                                )}
                              </div>

                              {call.tokens_in !== null && call.tokens_out !== null && (
                                <div className="flex gap-4 mb-3 text-sm">
                                  <span className="text-gray-600">
                                    Tokens In: <span className="font-medium">{call.tokens_in}</span>
                                  </span>
                                  <span className="text-gray-600">
                                    Tokens Out: <span className="font-medium">{call.tokens_out}</span>
                                  </span>
                                  <span className="text-gray-600">
                                    Total: <span className="font-medium">{call.tokens_in + call.tokens_out}</span>
                                  </span>
                                </div>
                              )}

                              <div className="space-y-2">
                                <JsonViewer data={call.request_json} title="Request" />
                                {call.response_json && (
                                  <JsonViewer data={call.response_json} title="Response" />
                                )}
                                {call.error_json && (
                                  <div className="p-2 bg-red-50 border border-red-200 rounded">
                                    <JsonViewer data={call.error_json} title="Error" />
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Validations */}
                    {run.llm_validations.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Validations ({run.llm_validations.length})</h3>
                        <div className="space-y-2">
                          {run.llm_validations.map((validation) => (
                            <div key={validation.id} className="border rounded-lg p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`px-2 py-1 text-xs rounded-full ${
                                  validation.result === 'pass' ? 'bg-green-100 text-green-800' :
                                  validation.result === 'fail' ? 'bg-red-100 text-red-800' :
                                  'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {validation.result}
                                </span>
                                <span className="text-sm text-gray-600">{formatDate(validation.created_at)}</span>
                              </div>
                              {validation.reasons_json && validation.reasons_json.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-sm font-medium text-gray-700 mb-1">סיבות דחייה:</p>
                                  <ul className="list-disc list-inside text-sm text-gray-600">
                                    {validation.reasons_json.map((reason, idx) => (
                                      <li key={idx}>{reason}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'retries' && retryLog && retryLog.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-amber-600" />
                        <h3 className="text-lg font-semibold text-gray-900">היסטוריית נסיונות וולידציה כושלים</h3>
                      </div>
                      <button
                        onClick={() => goToLLMErrors(run.id)}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-50 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        צפה ב-LLM Monitor
                      </button>
                    </div>
                    <p className="text-sm text-gray-600">
                      האבחון נכשל בוולידציה {retryLog.length} פעם לפני שהגיע לתוצאה הסופית (או נכשל לצמיתות).
                      המשתמש אינו מודע לנסיונות אלה.
                    </p>
                    <div className="space-y-3">
                      {retryLog.map((entry) => (
                        <div key={entry.id} className="border border-red-200 rounded-lg p-4 bg-red-50">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-red-900">נסיון {entry.attempt_number}</span>
                            <span className="text-sm text-gray-500">{formatDate(entry.failed_at)}</span>
                          </div>
                          <p className="text-sm text-red-800 font-mono break-all">{entry.failure_reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'result' && run.result && (
                  <div className="space-y-4">
                    {run.result.presentation_media_id && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Video className="w-5 h-5 text-green-600" />
                            <span className="font-medium text-green-900">מצגת זמינה</span>
                          </div>
                          <button className="flex items-center gap-2 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm">
                            <Download className="w-4 h-4" />
                            הורדה
                          </button>
                        </div>
                        <p className="text-sm text-green-800 mt-2">Presentation ID: {run.result.presentation_media_id}</p>
                      </div>
                    )}
                    <JsonViewer data={run.result.result_json} title="Diagnosis Result" />
                    <div className="text-sm text-gray-600">
                      נוצר בתאריך: {formatDate(run.result.created_at)}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
