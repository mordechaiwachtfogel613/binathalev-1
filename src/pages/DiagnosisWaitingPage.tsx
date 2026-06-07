import { useParams, useNavigate, Link, Navigate } from 'react-router-dom'
import { useDiagnosisPolling } from '@/hooks/useDiagnosisPolling'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { PageLayout } from '@/components/ui'
import { completeDiagnosisDev } from '@/api/diagnosis'
import { getProductById } from '@/api/products'
import { isBookProduct } from '@/utils/product'
import { useState, useEffect, useRef } from 'react'
import { Mail, Phone, CheckCircle } from 'lucide-react'

function DiagnosisWaitingPage() {
  const { diagnosisId } = useParams<{ diagnosisId: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation(['diagnosis', 'common'])
  const { handleError } = useErrorHandler()
  const [isCompletingDev, setIsCompletingDev] = useState(false)

  const hasNavigatedRef = useRef(false)

  const {
    diagnosis,
    isLoading,
    error,
    isProcessing,
    isCompleted,
    isFailed,
    isTimeout,
    progress,
    retryConnection,
  } = useDiagnosisPolling({
    diagnosisId: diagnosisId!,
    enabled: !!diagnosisId,
  })

  // Detect book products as soon as we know the product. Book products do not
  // expose the diagnosis processing screen — they go straight to the book
  // order tracking page.
  const { data: product } = useQuery({
    queryKey: ['product', diagnosis?.product_id],
    queryFn: () => getProductById(diagnosis!.product_id),
    enabled: !!diagnosis?.product_id,
  })
  const isBook = isBookProduct(product)

  useEffect(() => {
    if (isCompleted && !hasNavigatedRef.current && !isBook) {
      hasNavigatedRef.current = true
      const timer = setTimeout(() => {
        navigate(`/diagnosis/${diagnosisId}/result`)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [isCompleted, diagnosisId, navigate, isBook])

  // Book products never see the diagnosis processing UI — redirect to the
  // dedicated book order status page (which handles "creating" stage too).
  if (isBook && diagnosisId) {
    return <Navigate to={`/diagnosis/${diagnosisId}/book-status`} replace />
  }

  const dir = i18n.language === 'he' ? 'rtl' : 'ltr'

  // ── Loading state ──
  if (!diagnosisId) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('diagnosis:waiting.missingId')}</p>
            <Link to="/dashboard" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
              {t('diagnosis:waiting.toDashboard')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (isLoading) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500 font-medium">{t('common:loading')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (error) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('diagnosis:waiting.loadError')}</p>
            <Link to="/dashboard" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
              {t('diagnosis:waiting.toDashboard')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  // ── Fixed user-facing steps, driven by internal prompt-based progress ──
  const internalPromptTotal = diagnosis?.total_prompts ?? 0
  const internalPromptCompleted = diagnosis?.completed_prompts ?? 0
  const computedPromptProgress = internalPromptTotal > 0
    ? Math.round(20 + (internalPromptCompleted / internalPromptTotal) * 65)
    : undefined
  const rawDisplayProgress = progress ?? computedPromptProgress ?? (isProcessing ? 5 : 0)
  const displayProgress = Math.max(0, Math.min(isCompleted ? 100 : rawDisplayProgress, 100))

  const processingSteps = [
    { key: 'preparation', label: t('diagnosis:waiting.stepPreparation') },
    { key: 'videoAnalysis', label: t('diagnosis:waiting.stepVideoAnalysis') },
    { key: 'patternAnalysis', label: t('diagnosis:waiting.stepDetectingPatterns') },
    { key: 'personalityProfile', label: t('diagnosis:waiting.stepPersonalityAnalysis') },
    { key: 'reportGeneration', label: t('diagnosis:waiting.stepReportGeneration') },
  ]
  const activeStepIndex = Math.min(
    processingSteps.length - 1,
    Math.floor((displayProgress / 100) * processingSteps.length)
  )

  // ── Failed / System Issue overlay (wireframe 15) ──
  if (isFailed) {
    return (
      <PageLayout>
        <main className="max-w-3xl mx-auto px-6 py-16">
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">⚠️</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {t('diagnosis:waiting.systemIssueTitle')}
            </h1>
            <p className="text-gray-600 max-w-md mx-auto">
              {diagnosis?.failure_reason || t('diagnosis:waiting.systemIssueDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-lg mx-auto">
            <a
              href="mailto:info@facepersona.com"
              className="flex flex-col items-center p-6 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors"
            >
              <Mail className="w-8 h-8 text-blue-600 mb-3" />
              <span className="font-semibold text-gray-900 mb-1">{t('diagnosis:waiting.emailSupport')}</span>
              <span className="text-xs text-gray-500">{t('diagnosis:waiting.emailSupportHours')}</span>
            </a>
            <a
              href="tel:+97235550123"
              className="flex flex-col items-center p-6 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors"
            >
              <Phone className="w-8 h-8 text-blue-600 mb-3" />
              <span className="font-semibold text-gray-900 mb-1">{t('diagnosis:waiting.callSupport')}</span>
              <span className="text-xs text-gray-500">{t('diagnosis:waiting.callSupportHours')}</span>
            </a>
          </div>

          <div className="text-center mt-8">
            <Link
              to="/dashboard"
              className="text-blue-600 font-semibold hover:underline"
            >
              {t('diagnosis:waiting.toDashboard')}
            </Link>
          </div>
        </main>
      </PageLayout>
    )
  }

  // ── Main processing view (wireframe 14) ──
  return (
    <PageLayout>

      <main className="max-w-3xl mx-auto px-6 py-16">
        {/* Graphic placeholder */}
        <div className="flex justify-center mb-10">
          {isCompleted ? (
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          ) : (
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 rounded-full border-4 border-blue-100"></div>
              <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl">🧠</span>
              </div>
            </div>
          )}
        </div>

        {/* Title */}
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {isCompleted
              ? t('diagnosis:waiting.completed')
              : t('diagnosis:waiting.assessmentInProgress')}
          </h1>
          <p className="text-gray-500">
            {isCompleted
              ? t('diagnosis:waiting.reportReady')
              : t('diagnosis:waiting.buildingProfile')}
          </p>
        </div>

        {/* Step progress */}
        {!isCompleted && (
          <div className="max-w-xl mx-auto mb-10">
            <div className="relative pt-4 pb-14">
              <div className="absolute top-7 start-0 end-0 h-2 rounded-full bg-gray-100" />
              <div
                className="absolute top-7 start-0 h-2 rounded-full bg-blue-600 transition-all duration-700"
                style={{ width: `${displayProgress}%` }}
              />

              {processingSteps.map((step, index) => {
                const stepPosition = processingSteps.length === 1
                  ? 0
                  : (index / (processingSteps.length - 1)) * 100
                const isDone = index < activeStepIndex
                const isActive = index === activeStepIndex
                return (
                  <div
                    key={step.key}
                    className="absolute top-3 flex w-20 -translate-x-1/2 flex-col items-center gap-2 text-center rtl:translate-x-1/2"
                    style={{ insetInlineStart: `${stepPosition}%` }}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 bg-white transition-all ${
                        isDone
                          ? 'border-blue-600 text-blue-600'
                          : isActive
                          ? 'border-blue-600 text-blue-600 shadow-sm ring-4 ring-blue-50'
                          : 'border-gray-200 text-gray-300'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : isActive ? (
                        <span className="w-3 h-3 rounded-full bg-current" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-current" />
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium leading-tight ${
                        isDone || isActive ? 'text-gray-900' : 'text-gray-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Estimated time */}
        {!isCompleted && (
          <p className="text-center text-sm text-gray-500 mb-8">
            {t('diagnosis:waiting.estimatedTime')}
          </p>
        )}

        {/* Timeout warning */}
        {isTimeout && !isCompleted && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-center">
            <p className="text-yellow-800 text-sm font-medium mb-3">{t('diagnosis:waiting.takingLong')}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700"
              >
                {t('diagnosis:waiting.checkStatus')}
              </button>
              <button
                onClick={retryConnection}
                className="px-4 py-2 bg-white text-yellow-800 border border-yellow-400 rounded-lg text-sm hover:bg-yellow-50"
              >
                {t('diagnosis:waiting.reconnect')}
              </button>
            </div>
          </div>
        )}

        {/* Leave & get email button */}
        {!isCompleted && (
          <div className="flex flex-col items-center gap-2 mb-8">
            <p className="text-sm text-gray-400">{t('diagnosis:waiting.leaveTitle')}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-blue-200 text-blue-600 text-sm font-medium hover:bg-blue-50 transition-colors"
            >
              <Mail className="w-4 h-4" />
              {t('diagnosis:waiting.leaveBtn')}
            </button>
          </div>
        )}

        {/* Completion notification */}
        {isCompleted && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <p className="text-green-800 font-medium">{t('diagnosis:waiting.reportReady')}</p>
          </div>
        )}

        {/* Product info */}
        {diagnosis && (
          <div className="text-center mt-8 pt-6 border-t border-gray-100">
            <p className="text-sm text-gray-400">
              {t('diagnosis:waiting.product')} <span className="font-medium text-gray-600">{diagnosis.product_title}</span>
            </p>
          </div>
        )}

        {/* DEV: Complete button */}
        {import.meta.env.DEV && isProcessing && !isCompleted && (
          <div className="mt-6 pt-4 border-t border-gray-100">
            <button
              onClick={async () => {
                setIsCompletingDev(true)
                try {
                  await completeDiagnosisDev(diagnosisId!)
                } catch (error) {
                  handleError(error)
                } finally {
                  setIsCompletingDev(false)
                }
              }}
              disabled={isCompletingDev}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
            >
              {isCompletingDev ? t('diagnosis:waiting.completing') : t('diagnosis:waiting.devComplete')}
            </button>
          </div>
        )}

        {/* Dashboard link */}
        <div className="text-center mt-6">
          <Link to="/dashboard" className="text-blue-600 text-sm font-medium hover:underline">
            {t('diagnosis:waiting.backToDashboard')}
          </Link>
        </div>
      </main>

    </PageLayout>
  )
}

export default DiagnosisWaitingPage
