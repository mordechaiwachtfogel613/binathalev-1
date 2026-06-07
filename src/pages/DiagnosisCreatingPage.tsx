import { useEffect, useRef, useMemo, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { createDiagnosis } from '@/api/diagnosis'
import type { CreateDiagnosisRequest, DiagnosisRun } from '@/api/diagnosis'
import { PageLayout } from '@/components/ui'

const PENDING_DIAGNOSIS_KEY = 'binat-halev-pending-diagnosis'

interface PendingDiagnosisState {
  request: CreateDiagnosisRequest
  isBookProduct: boolean
}

function DiagnosisCreatingPage(): JSX.Element {
  const navigate = useNavigate()
  const location = useLocation()
  const { t, i18n } = useTranslation(['video', 'common'])
  const { handleError } = useErrorHandler()

  const hasStartedRef = useRef(false)
  const dir = i18n.language === 'he' ? 'rtl' : 'ltr'

  // Read payload from router state (normal flow) or sessionStorage (refresh recovery)
  const payload = useMemo<PendingDiagnosisState | null>(() => {
    const statePayload = location.state as PendingDiagnosisState | null
    if (statePayload?.request) return statePayload

    const stored = sessionStorage.getItem(PENDING_DIAGNOSIS_KEY)
    if (!stored) return null
    try {
      return JSON.parse(stored) as PendingDiagnosisState
    } catch {
      return null
    }
  }, [location.state])

  const clearPending = useCallback((): void => {
    sessionStorage.removeItem(PENDING_DIAGNOSIS_KEY)
  }, [])

  const createMutation = useMutation({
    mutationFn: createDiagnosis,
    onSuccess: (diagnosis: DiagnosisRun): void => {
      clearPending()
      if (payload?.isBookProduct) {
        navigate(`/diagnosis/${diagnosis.id}/book-checkout`, { replace: true })
      } else {
        navigate(`/diagnosis/${diagnosis.id}/waiting`, { replace: true })
      }
    },
    onError: (error: unknown): void => {
      clearPending()
      handleError(error)
      const params = new URLSearchParams()
      if (payload?.request.product_id) params.set('product_id', payload.request.product_id)
      if (payload?.request.order_id) params.set('order_id', payload.request.order_id)
      navigate(`/video?${params.toString()}`, { replace: true })
    },
  })

  useEffect(() => {
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    if (!payload) {
      navigate('/video', { replace: true })
      return
    }

    createMutation.mutate(payload.request)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <PageLayout noFooter>
      <div
        className="flex flex-col items-center justify-center min-h-[60vh] gap-6"
        dir={dir}
      >
        <div className="animate-spin rounded-full h-14 w-14 border-4 border-blue-600 border-t-transparent" />
        <p className="text-xl font-semibold text-gray-800">{t('video:creatingDiagnosis')}</p>
        <p className="text-sm text-gray-500">{t('video:creatingDiagnosisSubtitle')}</p>
      </div>
    </PageLayout>
  )
}

export default DiagnosisCreatingPage
