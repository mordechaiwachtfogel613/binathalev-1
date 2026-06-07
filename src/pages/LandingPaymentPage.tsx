/**
 * LandingPaymentPage — Nedarim payment step for the guest-checkout flow.
 *
 * Reached after LandingCheckoutPage submits the form and obtains a guest token.
 * Reads ?order_id=&slug=&existing=1 from the URL, loads the guest token from
 * sessionStorage, then renders the same Nedarim iframe used by CheckoutPage.
 *
 * After a successful payment the user is redirected to
 * /landing-checkout/success?order_id=... where they can claim their account.
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { Loader2, Lock } from 'lucide-react'

import {
  initiateNedarimPayment,
  getPaymentStatus,
  type NedarimInitiateResponse,
} from '@/api/payments'
import { loadGuestToken, getLandingPage } from '@/api/landing'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { Container } from '@/components/ui'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { formatPrice } from '@/utils/formatPrice'

const NEDARIM_ORIGIN = 'https://www.matara.pro'
const PAYMENT_CONFIRMATION_TIMEOUT_MS = 300_000
const FAILED_PAYMENT_STATUSES = new Set(['failed', 'cancelled', 'refunded'])

const nedarimIframePayloadSchema = z.object({
  Mosad: z.string().trim().min(1),
  ApiValid: z.string().trim().min(1),
  PaymentType: z.string().trim().min(1),
  Amount: z.string().regex(/^\d+(\.\d{2})$/),
  Tashlumim: z.string().regex(/^([1-9]|1[0-2])$/),
  Currency: z.enum(['1', '2']),
  FirstName: z.string().trim().min(1).max(50),
  LastName: z.string().max(50),
  Mail: z.string().trim().email().max(50),
  Phone: z.string().max(20),
  Zeout: z.string().max(9),
  Comment: z.string().max(300),
  Param2: z.string().trim().min(16),
  Groupe: z.string(),
  CallBack: z.string(),
})

interface NedarimMessage {
  Name: string
  Value?: unknown
}

interface NedarimTransactionResponse {
  Status: 'Success' | 'Error' | string
  Message?: string
  TransactionId?: string | number
  ConfirmationNumber?: string | number
}

function LandingPaymentPageInner(): JSX.Element {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation(['checkout', 'landing', 'errors'])
  const { handleError } = useErrorHandler()

  const orderId = searchParams.get('order_id')
  const slug = searchParams.get('slug')
  const isExistingAccount = searchParams.get('existing') === '1'

  const guestToken = orderId ? loadGuestToken(orderId) : null

  const [iframeData, setIframeData] = useState<NedarimInitiateResponse | null>(null)
  const [iframeHeight, setIframeHeight] = useState<number>(420)
  const [pendingIframePayload, setPendingIframePayload] = useState<Record<string, unknown> | null>(null)
  const [isInitiating, setIsInitiating] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null)
  const [hasTimedOut, setHasTimedOut] = useState(false)
  const [chargeAttempted, setChargeAttempted] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [payButtonReady, setPayButtonReady] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const transactionSubmittedRef = useRef(false)

  const { data: landingPage } = useQuery({
    queryKey: ['landing-page-public', slug],
    queryFn: () => getLandingPage(slug!),
    enabled: !!slug,
    staleTime: 5 * 60 * 1000,
  })

  // Initiate payment on mount (and on retry)
  useEffect(() => {
    if (!orderId || !guestToken) return
    let cancelled = false
    setIsInitiating(true)
    setPendingIframePayload(null)
    setIframeData(null)
    initiateNedarimPayment({ order_id: orderId }, guestToken)
      .then((data) => {
        if (cancelled) return
        if (data.payload.free_order) {
          navigate(
            `/landing-checkout/success?order_id=${orderId}&slug=${slug ?? ''}${isExistingAccount ? '&existing=1' : ''}`,
          )
          return
        }
        setIframeData(data)
        const rawPayload = data.payload as Record<string, unknown>
        const parsed = nedarimIframePayloadSchema.safeParse(rawPayload)
        if (parsed.success) {
          setPendingIframePayload(rawPayload)
        } else {
          setPaymentError(t('checkout:payment.invalidPayload'))
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        handleError(err)
      })
      .finally(() => {
        if (!cancelled) setIsInitiating(false)
      })
    return () => { cancelled = true }
  }, [orderId, guestToken, retryCount]) // eslint-disable-line react-hooks/exhaustive-deps

  // Poll for confirmation once charge is attempted
  const { data: paymentStatus } = useQuery({
    queryKey: ['payment-status-guest', confirmingOrderId],
    queryFn: () => getPaymentStatus(confirmingOrderId!, guestToken),
    enabled: !!confirmingOrderId && !!guestToken,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'paid' || (status && FAILED_PAYMENT_STATUSES.has(status)) || hasTimedOut) {
        return false
      }
      return 2000
    },
  })

  useEffect(() => {
    if (!confirmingOrderId) return undefined
    setHasTimedOut(false)
    const id = window.setTimeout(() => setHasTimedOut(true), PAYMENT_CONFIRMATION_TIMEOUT_MS)
    return () => window.clearTimeout(id)
  }, [confirmingOrderId])

  useEffect(() => {
    if (paymentStatus?.status === 'paid') {
      navigate(
        `/landing-checkout/success?order_id=${confirmingOrderId}&slug=${slug ?? ''}${isExistingAccount ? '&existing=1' : ''}`,
      )
    }
  }, [paymentStatus, confirmingOrderId, navigate, slug, isExistingAccount])

  // 300ms anti-ghost-click: enable Pay only after terms are agreed
  useEffect(() => {
    if (!agreeTerms) {
      setPayButtonReady(false)
      return undefined
    }
    const id = window.setTimeout(() => setPayButtonReady(true), 300)
    return () => window.clearTimeout(id)
  }, [agreeTerms])

  const handleIframeLoad = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { Name: 'GetHeight' } as NedarimMessage,
      NEDARIM_ORIGIN,
    )
  }, [])

  const handleSubmitPayment = useCallback(async () => {
    if (!pendingIframePayload || isProcessing || !agreeTerms) return
    setIsProcessing(true)
    transactionSubmittedRef.current = true
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { Name: 'FinishTransaction2', Value: pendingIframePayload } as NedarimMessage,
        NEDARIM_ORIGIN,
      )
    } catch (err: unknown) {
      handleError(err)
      setIsProcessing(false)
      transactionSubmittedRef.current = false
    }
  }, [pendingIframePayload, isProcessing, agreeTerms, handleError])

  // Listen for Nedarim messages
  useEffect(() => {
    if (!iframeData) return undefined

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== NEDARIM_ORIGIN) return
      const msg = event.data as NedarimMessage
      if (!msg?.Name) return

      if (msg.Name === 'Height' && typeof msg.Value === 'number') {
        setIframeHeight(Math.max(300, msg.Value as number))
        return
      }

      if (msg.Name === 'TransactionResponse') {
        const resp = msg.Value as NedarimTransactionResponse
        const wasSubmitted = transactionSubmittedRef.current
        transactionSubmittedRef.current = false

        if (resp.Status === 'Success') {
          setChargeAttempted(true)
          setConfirmingOrderId(orderId)
        } else if (wasSubmitted && resp.TransactionId) {
          // שב"א / temp transaction — charge may have gone through, poll the server
          setChargeAttempted(true)
          setConfirmingOrderId(orderId)
        } else {
          setIsProcessing(false)
          setPaymentError(resp.Message ?? t('checkout:payment.genericError'))
        }
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [iframeData, orderId, t])

  // --------------------------------------------------------------------------
  // Render: missing state
  // --------------------------------------------------------------------------
  if (!orderId || !guestToken) {
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <p className="text-gray-600">{t('landing:paymentPage.missingToken')}</p>
      </div>
    )
  }

  // Loading
  if (isInitiating) {
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
      </div>
    )
  }

  // Confirming after charge
  if (chargeAttempted && confirmingOrderId) {
    if (hasTimedOut) {
      return (
        <div className="flex items-center justify-center min-h-screen" dir="rtl">
          <div className="text-center space-y-3 max-w-sm">
            <p className="text-gray-700 font-medium">{t('checkout:success.timeout')}</p>
            <p className="text-sm text-gray-500">{t('checkout:success.checkEmail')}</p>
          </div>
        </div>
      )
    }
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600 mx-auto" />
          <p className="text-gray-600 font-medium">{t('checkout:success.verifying')}</p>
        </div>
      </div>
    )
  }

  // Payment error
  if (paymentError) {
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <div className="text-center space-y-4 max-w-sm">
          <p className="text-red-600 font-semibold">{paymentError}</p>
          <button
            type="button"
            onClick={() => {
              setPaymentError(null)
              setIsProcessing(false)
              setRetryCount((c) => c + 1)
            }}
            className="text-blue-600 underline text-sm"
          >
            {t('common:tryAgain')}
          </button>
        </div>
      </div>
    )
  }

  // Iframe
  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <Container>
        <div className="max-w-lg mx-auto py-10 space-y-4">
          <h2 className="text-xl font-bold text-gray-900 text-center">
            {t('landing:paymentPage.title')}
          </h2>

          {/* Order summary card */}
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
            {landingPage && (
              <h3 className="font-semibold text-gray-900 text-base pb-3 border-b border-gray-100">
                {i18n.language === 'he' ? landingPage.productTitle.he : landingPage.productTitle.en}
              </h3>
            )}
            {iframeData && (
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-700">{t('checkout:amountPayable')}</span>
                <span className="text-xl font-bold text-blue-600">
                  {formatPrice(iframeData.amount_cents, iframeData.currency, i18n.language)}
                </span>
              </div>
            )}
            {iframeData && iframeData.tashlumim > 1 && (
              <div className="flex justify-between items-center text-sm text-gray-600">
                <span>{t('checkout:nedarim.installmentsLabel')}</span>
                <span className="font-medium">
                  {t('checkout:nedarim.payInNPayments', { count: iframeData.tashlumim })}
                </span>
              </div>
            )}
          </div>

          {/* Nedarim iframe */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {iframeData ? (
              <iframe
                ref={iframeRef}
                src={iframeData.iframe_url}
                title={t('landing:paymentPage.iframeTitle')}
                width="100%"
                height={iframeHeight}
                className="border-0"
                onLoad={handleIframeLoad}
                sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
              />
            ) : (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            )}
            <div className="px-4 pb-3 flex items-center gap-1.5 text-xs text-gray-400">
              <Lock className="w-3 h-3" />
              {t('checkout:nedarim.poweredBy')}
            </div>
          </div>

          {/* Terms consent */}
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">{t('checkout:consentTerms')}</span>
          </label>

          {/* Pay button */}
          <button
            type="button"
            onClick={() => void handleSubmitPayment()}
            disabled={isProcessing || isInitiating || !pendingIframePayload || !payButtonReady || !agreeTerms}
            className="w-full py-3.5 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? t('checkout:processingPayment') : t('checkout:pay')}
          </button>
        </div>
      </Container>
    </div>
  )
}

export default function LandingPaymentPage(): JSX.Element {
  return (
    <ErrorBoundary>
      <LandingPaymentPageInner />
    </ErrorBoundary>
  )
}
