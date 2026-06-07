import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { getProductById } from '@/api/products'
import { createOrder, type Order } from '@/api/orders'
import {
  initiateNedarimPayment,
  getPaymentStatus,
  type NedarimInitiateResponse,
} from '@/api/payments'
import { validateCoupon, type CouponValidateResponse } from '@/api/coupons'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from 'react-i18next'
import { useModal } from '@/contexts/ModalContext'
import { PageLayout } from '@/components/ui'
import { Tag, X, Loader2, CheckCircle, Lock } from 'lucide-react'
import { formatPrice } from '@/utils/formatPrice'

const NEDARIM_ORIGIN = 'https://www.matara.pro'
// Clearinghouse confirmation can take several minutes for temp transactions.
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
  // CallBack tells Nedarim where to POST the server-to-server webhook.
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

function CheckoutPage() {
  const { productId } = useParams<{ productId: string }>()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const { t, i18n } = useTranslation(['checkout', 'common'])

  const [order, setOrder] = useState<Order | null>(null)
  const [iframeData, setIframeData] = useState<NedarimInitiateResponse | null>(null)
  const [iframeHeight, setIframeHeight] = useState<number>(420)
  const [pendingIframePayload, setPendingIframePayload] = useState<Record<string, unknown> | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isInitiating, setIsInitiating] = useState(false)
  const [confirmingOrderId, setConfirmingOrderId] = useState<string | null>(null)
  const [hasConfirmationTimedOut, setHasConfirmationTimedOut] = useState(false)
  // True when FinishTransaction2 was submitted and we entered confirming mode.
  // Used to distinguish "charge went through, clearinghouse slow" from "genuine
  // failure" so we never show "try again" when the user may already be charged.
  const [chargeAttempted, setChargeAttempted] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [tashlumim, setTashlumim] = useState(1)

  // Consent checkbox
  const [agreeTerms, setAgreeTerms] = useState(false)

  // Coupon state
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidateResponse | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false)

  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const pendingIframePayloadRef = useRef<Record<string, unknown> | null>(null)
  // Prevents concurrent/double handlePay calls regardless of closure staleness
  const initInFlightRef = useRef(false)
  // Set to true once FinishTransaction2 is dispatched; used in TransactionResponse
  // handler to decide whether the webhook (server) or the iframe message is the
  // source of truth.  A non-Success TransactionResponse after we already sent the
  // transaction must NOT be treated as a definitive failure — the charge may have
  // gone through and the server webhook is the authoritative confirmation.
  const transactionSubmittedRef = useRef(false)

  useEffect(() => {
    pendingIframePayloadRef.current = pendingIframePayload
  }, [pendingIframePayload])

  const { openLoginModal } = useModal()
  useEffect(() => {
    if (!loading && !user) {
      openLoginModal(`/checkout/${productId}`, { isRequired: true })
    }
  }, [loading, user, openLoginModal, productId])

  const { data: product, isLoading: loadingProduct } = useQuery({
    queryKey: ['product', productId, i18n.language],
    queryFn: () => getProductById(productId!),
    enabled: !!productId,
  })

  const createOrderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (createdOrder) => setOrder(createdOrder),
  })

  useEffect(() => {
    if (!confirmingOrderId) return undefined
    setHasConfirmationTimedOut(false)
    const timeoutId = window.setTimeout(() => {
      setHasConfirmationTimedOut(true)
    }, PAYMENT_CONFIRMATION_TIMEOUT_MS)
    return () => window.clearTimeout(timeoutId)
  }, [confirmingOrderId])

  const paymentStatusQuery = useQuery({
    queryKey: ['payment-status', confirmingOrderId],
    queryFn: () => getPaymentStatus(confirmingOrderId!),
    enabled: !!confirmingOrderId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (
        status === 'paid' ||
        (status && FAILED_PAYMENT_STATUSES.has(status)) ||
        hasConfirmationTimedOut
      ) {
        return false
      }
      return 2000
    },
  })

  const resetPaymentAttempt = useCallback(() => {
    initInFlightRef.current = false
    transactionSubmittedRef.current = false
    setOrder(null)
    setIframeData(null)
    setPendingIframePayload(null)
    setIsProcessing(false)
    setIsInitiating(false)
    setConfirmingOrderId(null)
    setHasConfirmationTimedOut(false)
    setChargeAttempted(false)
    setPaymentError(null)
  }, [])

  // ─── Coupon validation ─────────────────────────────────
  const handleValidateCoupon = async () => {
    if (isProcessing) return
    const code = couponInput.trim()
    if (!code) return
    setCouponError(null)
    setIsValidatingCoupon(true)
    try {
      const result = await validateCoupon({
        code,
        product_id: productId,
        order_amount_cents: product?.price?.amount_cents,
      })
      if (result.valid) {
        setAppliedCoupon(result)
        setCouponError(null)
        initInFlightRef.current = false
        resetPaymentAttempt()
      } else {
        setAppliedCoupon(null)
        setCouponError(result.message)
      }
    } catch (err) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setAppliedCoupon(null)
      setCouponError(detail || t('checkout:coupon.error'))
    } finally {
      setIsValidatingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    if (isProcessing) return
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponError(null)
    resetPaymentAttempt()
  }

  // ─── Computed totals ───────────────────────────────────
  const originalAmountCents = product?.price?.amount_cents ?? 0
  const currency = product?.price?.currency ?? 'ILS'

  let discountAmountCents = 0
  if (appliedCoupon?.preview) {
    discountAmountCents = appliedCoupon.preview.discount_amount_cents
  }
  const finalAmountCents = Math.max(0, originalAmountCents - discountAmountCents)
  const allConsentsGiven = agreeTerms

  // Ghost-click prevention: the Pay button must not become enabled in the same
  // render cycle that the terms checkbox is checked.  On mobile, a tap on the
  // checkbox fires touchstart → onChange → re-render → touchend, and the freshly-
  // enabled button can receive the touchend as a click.  Delaying activation by
  // 300 ms (the classic iOS double-tap window) breaks that timing.
  const [payButtonReady, setPayButtonReady] = useState(false)
  useEffect(() => {
    if (!allConsentsGiven) {
      setPayButtonReady(false)
      return
    }
    const timer = window.setTimeout(() => setPayButtonReady(true), 300)
    return () => window.clearTimeout(timer)
  }, [allConsentsGiven])
  const installmentsAvailable = currency === 'ILS' && finalAmountCents > 0
  const paymentStatus = paymentStatusQuery.data?.status
  const isPaymentPaid = paymentStatus === 'paid'
  const isPaymentFailed = paymentStatus ? FAILED_PAYMENT_STATUSES.has(paymentStatus) : false
  const requiresShipping = !!product?.requires_shipping
  const isBookProduct = requiresShipping || product?.result_layout === 'book'
  const nextStartPath = confirmingOrderId
    ? isBookProduct
      ? `/video?product_id=${productId}&order_id=${confirmingOrderId}`
      : requiresShipping
        ? `/orders/${confirmingOrderId}/shipping?product_id=${productId}`
        : `/video?product_id=${productId}&order_id=${confirmingOrderId}`
    : `/video?product_id=${productId}`

  const validateIframePayload = useCallback(
    (payload: NedarimInitiateResponse['payload']): Record<string, unknown> | null => {
      const result = nedarimIframePayloadSchema.safeParse(payload)
      if (result.success) {
        return result.data
      }
      setPaymentError(t('checkout:nedarim.invalidPayload'))
      setIsProcessing(false)
      setIsInitiating(false)
      return null
    },
    [t],
  )

  // ─── Step 1: ensure order exists, then initiate Nedarim ───
  const ensureOrderAndInitiate = useCallback(async (): Promise<{
    order: Order
    initData: NedarimInitiateResponse
  } | null> => {
    if (!productId) return null

    const couponCodes = appliedCoupon?.preview
      ? [appliedCoupon.preview.coupon_code]
      : undefined

    let currentOrder = order
    if (!currentOrder) {
      currentOrder = await createOrder({
        product_id: productId,
        quantity: 1,
        coupon_codes: couponCodes,
      })
      setOrder(currentOrder)
    }

    const initData = await initiateNedarimPayment({
      order_id: currentOrder.id,
      tashlumim: installmentsAvailable ? tashlumim : 1,
    })
    setIframeData(initData)
    return { order: currentOrder, initData }
  }, [productId, appliedCoupon, order, tashlumim, installmentsAvailable])

  // ─── Step 2: post payload into iframe once it loads ───
  const postFinishTransaction = useCallback((payload: Record<string, unknown>) => {
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      { Name: 'FinishTransaction2', Value: payload } satisfies NedarimMessage,
      NEDARIM_ORIGIN,
    )
  }, [])

  // ─── Listen to iframe postMessage events ───
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.origin !== NEDARIM_ORIGIN) return
      const data = event.data as NedarimMessage | undefined
      if (!data || typeof data !== 'object' || !('Name' in data)) return

      switch (data.Name) {
        case 'Height': {
          const value = Number(data.Value)
          if (Number.isFinite(value) && value > 0) setIframeHeight(value + 20)
          break
        }
        case 'PaymentFormReady': {
          // Nedarim Plus fires this once the form has loaded and is ready.
          // FinishTransaction2 is sent when the user clicks the Pay button below.
          break
        }
        case 'TransactionResponse': {
          const response = data.Value as NedarimTransactionResponse | undefined
          const wasSubmitted = transactionSubmittedRef.current
          transactionSubmittedRef.current = false

          if (response?.Status === 'Success') {
            if (order && productId) {
              setPendingIframePayload(null)
              setIframeData(null)
              setIsProcessing(false)
              setIsInitiating(false)
              setChargeAttempted(wasSubmitted)
              setConfirmingOrderId(order.id)
            }
          } else if (wasSubmitted && order && response?.TransactionId) {
            // The payload was dispatched AND Nedarim assigned a TransactionId —
            // the charge may have gone through even though confirmation is delayed
            // (e.g. temporary/שב"א transaction).  Let the server webhook be the
            // authoritative source of truth rather than showing a hard error.
            setPendingIframePayload(null)
            setIframeData(null)
            setIsProcessing(false)
            setIsInitiating(false)
            setChargeAttempted(true)
            setConfirmingOrderId(order.id)
          } else {
            // Form validation error or payment rejected without a TransactionId —
            // no charge went through; let the user correct their details and retry.
            setIsProcessing(false)
            setPendingIframePayload(null)
            setPaymentError(response?.Message || t('checkout:nedarim.iframeError'))
          }
          break
        }
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [navigate, order, productId, t, postFinishTransaction])

  // ─── Pay: load iframe + post payload ───
  const handlePay = useCallback(async () => {
    if (!productId || !user) return
    setPaymentError(null)
    setIsProcessing(true)
    setIsInitiating(true)
    try {
      const result = await ensureOrderAndInitiate()
      if (!result) return

      // Free order: server already marked PAID; jump to success.
      if (result.initData.payload.free_order) {
        setIsInitiating(false)
        setIsProcessing(false)
        setConfirmingOrderId(result.order.id)
        return
      }

      const validPayload = validateIframePayload(result.initData.payload)
      if (!validPayload) return
      setPendingIframePayload(validPayload)
      // Payload is ready; wait for user to click Pay.
      setIsProcessing(false)
      setIsInitiating(false)
    } catch (err) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setPaymentError(detail || t('checkout:nedarim.iframeError'))
      setIsProcessing(false)
      setIsInitiating(false)
    }
  }, [productId, user, ensureOrderAndInitiate, validateIframePayload, t])

  // ─── Auto-initiate iframe as soon as the product is loaded ───
  // The iframe holds the (PCI-compliant) card fields, so we want it visible
  // from the start — the user fills card + coupon + consents in one screen
  // and clicks the iframe's own Pay button to finalize.
  useEffect(() => {
    if (!product) return
    if (finalAmountCents <= 0) return
    if (iframeData || pendingIframePayload) return
    if (isProcessing || isInitiating) return
    if (confirmingOrderId) return
    if (paymentError) return
    void handlePay()
  }, [
    product,
    finalAmountCents,
    iframeData,
    pendingIframePayload,
    isProcessing,
    isInitiating,
    confirmingOrderId,
    paymentError,
    handlePay,
  ])

  // ─── Initial iframe load: ask for height only ───
  // The iframe contains only card fields (no internal Pay button).
  // FinishTransaction2 is sent when the user clicks the Pay button below.
  const handleIframeLoad = () => {
    setIsInitiating(false)
    iframeRef.current?.contentWindow?.postMessage(
      { Name: 'GetHeight' } satisfies NedarimMessage,
      NEDARIM_ORIGIN,
    )
  }

  // ─── User clicks Pay: send transaction payload to iframe ───
  const handleSubmitPayment = () => {
    if (!allConsentsGiven) return
    const payload = pendingIframePayloadRef.current
    if (!payload) return
    setPaymentError(null)
    setIsProcessing(true)
    transactionSubmittedRef.current = true
    postFinishTransaction(payload)
  }

  // ─── Render guards ───
  if (loadingProduct) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500 font-medium">{t('checkout:preparingPayment')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (!product) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('checkout:productNotFound')}</p>
            <Link
              to="/products"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              {t('checkout:backToCatalog')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">{t('checkout:title')}</h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10">
          {/* Left column: payment + consents + iframe */}
          <div className="space-y-8">
            {confirmingOrderId ? (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
                {isPaymentPaid ? (
                  <>
                    <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" />
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      {t('checkout:success.title')}
                    </h2>
                    <p className="text-lg text-gray-600 mb-8 font-medium">
                      {t('checkout:success.thanks')}
                    </p>

                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-6 mb-8 text-start">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">
                        {t('checkout:success.whatsNext')}
                      </h3>
                      <ol className="list-decimal list-inside space-y-2 text-gray-700 font-medium">
                        <li>{t('checkout:success.step1')}</li>
                        <li>{t('checkout:success.step2')}</li>
                        <li>{t('checkout:success.step3')}</li>
                        <li>{t('checkout:success.step4')}</li>
                      </ol>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <button
                        type="button"
                        onClick={() => navigate(nextStartPath)}
                        className="px-6 py-3 bg-blue-600 text-white rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
                      >
                        {isBookProduct
                          ? t('checkout:success.startNow')
                          : requiresShipping
                            ? t('checkout:success.addShippingAddress')
                            : t('checkout:success.startNow')}
                      </button>
                      <Link
                        to="/dashboard"
                        className="px-6 py-3 bg-gray-100 text-gray-800 rounded-lg text-lg font-semibold hover:bg-gray-200 transition-colors"
                      >
                        {t('common:nav.dashboard')}
                      </Link>
                    </div>

                    <p className="text-sm text-gray-500 mt-8 pt-6 border-t border-gray-200">
                      {t('checkout:success.orderNumber')} <span className="font-mono">{confirmingOrderId}</span>
                    </p>
                  </>
                ) : isPaymentFailed || hasConfirmationTimedOut ? (
                  <>
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-5xl font-black ${chargeAttempted ? 'bg-yellow-50 text-yellow-500' : 'bg-red-100 text-red-600'}`}>
                      {chargeAttempted
                        ? <Loader2 className="w-10 h-10 animate-spin" />
                        : <X className="w-10 h-10" />}
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      {isPaymentFailed && !chargeAttempted
                        ? t('checkout:success.paymentFailedTitle')
                        : t('checkout:success.verificationDelayedTitle')}
                    </h2>
                    <p className="text-lg text-gray-600 mb-8">
                      {isPaymentFailed && !chargeAttempted
                        ? t('checkout:success.paymentFailedDesc')
                        : t('checkout:success.verificationDelayedDesc')}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      {/* Only offer "try again" when we have no evidence the charge
                          went through.  If chargeAttempted is true the user may
                          already be charged and a retry would cause a double charge. */}
                      {!chargeAttempted && (
                        <button
                          type="button"
                          onClick={resetPaymentAttempt}
                          className="px-6 py-3 bg-blue-600 text-white rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors"
                        >
                          {t('checkout:success.tryPaymentAgain')}
                        </button>
                      )}
                      <Link
                        to="/dashboard"
                        className="px-6 py-3 bg-gray-100 text-gray-800 rounded-lg text-lg font-semibold hover:bg-gray-200 transition-colors"
                      >
                        {t('common:nav.dashboard')}
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-6">
                      <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900 mb-4">
                      {t('checkout:success.processingPayment')}
                    </h2>
                    <p className="text-lg text-gray-600 mb-8">
                      {paymentStatusQuery.isLoading
                        ? t('checkout:success.verifying')
                        : t('checkout:success.verifyingDesc')}
                    </p>
                    <div className="animate-pulse bg-gray-100 h-2 w-full rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-full w-1/2" />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
            {/* Coupon section */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {t('checkout:coupon.title')}
              </h2>
              {appliedCoupon?.valid ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div>
                      <span className="font-bold text-green-800 text-sm">
                        {appliedCoupon.preview?.coupon_code}
                      </span>
                      {appliedCoupon.preview?.discount_description && (
                        <p className="text-xs text-green-600 mt-0.5">
                          {appliedCoupon.preview.discount_description}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    disabled={isProcessing}
                    className="text-green-600 hover:text-red-500 transition-colors p-1"
                    aria-label={t('checkout:coupon.remove')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase())
                        setCouponError(null)
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleValidateCoupon()}
                      placeholder={t('checkout:coupon.placeholder')}
                      className={`flex-1 px-4 py-3 border rounded-lg text-sm font-medium outline-none transition-colors ${
                        couponError
                          ? 'border-red-300 focus:border-red-500'
                          : 'border-gray-300 focus:border-blue-500'
                      }`}
                      disabled={isValidatingCoupon || isProcessing}
                    />
                    <button
                      onClick={handleValidateCoupon}
                      disabled={!couponInput.trim() || isValidatingCoupon || isProcessing}
                      className="px-5 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                      {isValidatingCoupon ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        t('checkout:coupon.apply')
                      )}
                    </button>
                  </div>
                  {couponError && (
                    <p className="text-red-500 text-xs font-medium mt-2">{couponError}</p>
                  )}
                </div>
              )}
            </div>

            {/* Payment details: heading + installments + iframe */}
            {finalAmountCents > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                  {t('checkout:nedarim.paymentDetailsTitle')}
                </h2>

                {installmentsAvailable && (
                  <div className="mb-4">
                    <label
                      htmlFor="tashlumim"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      {t('checkout:nedarim.installmentsLabel')}
                    </label>
                    <input
                      id="tashlumim"
                      type="number"
                      min={1}
                      max={3}
                      value={tashlumim}
                      onChange={(e) => {
                        const val = Math.min(3, Math.max(1, Number(e.target.value) || 1))
                        initInFlightRef.current = false
                        setTashlumim(val)
                        setIframeData(null)
                        setPendingIframePayload(null)
                        setIsProcessing(false)
                        setIsInitiating(false)
                        setPaymentError(null)
                      }}
                      disabled={!!iframeData}
                      className="w-24 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 transition-colors disabled:bg-gray-100"
                    />
                  </div>
                )}

                {(isInitiating || !iframeData) && (
                  <div className="flex items-center justify-center py-10 text-sm text-gray-500 border border-gray-200 rounded-lg bg-gray-50">
                    <Loader2 className="w-5 h-5 animate-spin me-2" />
                    {t('checkout:nedarim.iframeLoading')}
                  </div>
                )}

                {iframeData && iframeData.iframe_url && (
                  <iframe
                    ref={iframeRef}
                    src={iframeData.iframe_url}
                    title="Nedarim Plus secure payment"
                    onLoad={handleIframeLoad}
                    style={{ height: iframeHeight }}
                    className="w-full border-0 bg-white"
                  />
                )}

                <p className="flex items-center gap-1.5 text-xs text-gray-400 mt-2">
                  <Lock className="w-3 h-3" />
                  {t('checkout:nedarim.poweredBy')}
                </p>
              </div>
            )}

            {/* Single consent */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{t('checkout:consentTerms')}</span>
            </label>

            {paymentError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-700 font-semibold text-sm">
                  {t('checkout:nedarim.errorTitle')}
                </p>
                <p className="text-red-600 text-sm mt-1">{paymentError}</p>
                <button
                  type="button"
                  onClick={resetPaymentAttempt}
                  className="mt-2 text-sm text-red-700 font-semibold underline hover:no-underline"
                >
                  {t('checkout:nedarim.retry')}
                </button>
              </div>
            )}

            {/* Pay / Confirm button */}
            {finalAmountCents > 0 ? (
              <button
                type="button"
                onClick={handleSubmitPayment}
                disabled={isProcessing || isInitiating || !pendingIframePayload || !payButtonReady}
                className="w-full py-3.5 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isProcessing
                  ? t('checkout:processingPayment')
                  : t('checkout:pay')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handlePay()}
                disabled={isProcessing || createOrderMutation.isPending || !payButtonReady}
                className="w-full py-3.5 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {isProcessing || createOrderMutation.isPending
                  ? t('checkout:processingPayment')
                  : t('checkout:coupon.confirmFree')}
              </button>
            )}
              </>
            )}
          </div>

          {/* Right column: order summary */}
          <div className="lg:sticky lg:top-6 h-fit">
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                {t('checkout:summary')}
              </h2>
              <div className="space-y-4">
                <div className="pb-4 border-b border-gray-200">
                  <h3 className="font-semibold text-gray-900">{product.title}</h3>
                  {product.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {product.description}
                    </p>
                  )}
                </div>

                {product.price && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">{t('checkout:subtotal')}</span>
                    <span
                      className={
                        discountAmountCents > 0
                          ? 'text-gray-400 line-through'
                          : 'text-gray-900 font-semibold'
                      }
                    >
                      {formatPrice(originalAmountCents, currency, i18n.language)}
                    </span>
                  </div>
                )}

                {discountAmountCents > 0 && (
                  <div className="flex justify-between items-center text-sm text-green-600">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      {t('checkout:coupon.discount')}
                    </span>
                    <span className="font-semibold">
                      - {formatPrice(discountAmountCents, currency, i18n.language)}
                    </span>
                  </div>
                )}

                {product.price && (
                  <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <span className="font-semibold text-gray-900">
                      {t('checkout:amountPayable')}
                    </span>
                    <span className="text-xl font-bold text-blue-600">
                      {formatPrice(finalAmountCents, currency, i18n.language)}
                    </span>
                  </div>
                )}

                {discountAmountCents > 0 && finalAmountCents === 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                    <p className="text-green-700 font-bold text-sm">
                      {t('checkout:coupon.freeOrder')}
                    </p>
                  </div>
                )}

                {product?.base_price_ils && currency !== 'ILS' && finalAmountCents > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                    <p className="text-blue-700 text-sm">
                      {t('checkout:chargedInILS', {
                        amount: formatPrice(product.base_price_ils.amount_cents, 'ILS', 'he'),
                      })}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

    </PageLayout>
  )
}

export default CheckoutPage
