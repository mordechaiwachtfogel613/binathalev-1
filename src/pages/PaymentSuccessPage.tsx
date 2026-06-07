import { useEffect, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getPaymentStatus } from '@/api/payments'
import { getProductById } from '@/api/products'
import { useTranslation } from 'react-i18next'
import { Container, Button, PageLayout } from '@/components/ui'

const PAYMENT_CONFIRMATION_TIMEOUT_MS = 90_000
const FAILED_PAYMENT_STATUSES = new Set(['failed', 'cancelled', 'refunded'])

function PaymentSuccessPage() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('order_id')
  const productId = searchParams.get('product_id')
  const { t } = useTranslation(['checkout', 'common'])
  const navigate = useNavigate()
  const [hasTimedOut, setHasTimedOut] = useState(false)

  useEffect(() => {
    if (!orderId) return undefined
    setHasTimedOut(false)
    const timeoutId = window.setTimeout(() => {
      setHasTimedOut(true)
    }, PAYMENT_CONFIRMATION_TIMEOUT_MS)
    return () => window.clearTimeout(timeoutId)
  }, [orderId])
  
  const { data: paymentStatus, isLoading } = useQuery({
    queryKey: ['payment-status', orderId],
    queryFn: () => getPaymentStatus(orderId!),
    enabled: !!orderId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === 'paid' || (status && FAILED_PAYMENT_STATUSES.has(status)) || hasTimedOut) {
        return false
      }
      return 2000
    },
  })

  const { data: product } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => getProductById(productId!),
    enabled: !!productId,
  })

  if (!orderId) {
    return (
      <PageLayout noFooter>
        <Container>
          <div className="flex items-center justify-center py-20" dir="rtl">
            <div className="text-center">
              <p className="text-red-600 font-semibold mb-4">{t('checkout:success.missingOrderId')}</p>
              <Link to="/products">
                <Button variant="primary">{t('checkout:success.backToCatalog')}</Button>
              </Link>
            </div>
          </div>
        </Container>
      </PageLayout>
    )
  }

  if (isLoading) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir="rtl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">{t('checkout:success.verifying')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  const isPaid = paymentStatus?.status === 'paid'
  const isPaymentFailed = paymentStatus?.status ? FAILED_PAYMENT_STATUSES.has(paymentStatus.status) : false
  const waitingForProduct = !!productId && !product
  const requiresShipping = !!product?.requires_shipping
  const isBookProduct = requiresShipping || product?.result_layout === 'book'

  // Book products now collect the shipping address AFTER the video upload, on
  // the BookCheckoutPage (which shows a live cover preview alongside the form).
  // Other shipping products keep using the dedicated address page first.
  const nextStartPath = productId
    ? isBookProduct
      ? `/video?product_id=${productId}&order_id=${orderId}`
      : requiresShipping
        ? `/orders/${orderId}/shipping?product_id=${productId}`
        : `/video?product_id=${productId}&order_id=${orderId}`
    : `/video?order_id=${orderId}`

  return (
    <PageLayout noFooter>

      <main className="py-12">
        <Container className="max-w-2xl">
          {isPaid ? (
            <div className="bg-white border-2 border-gray-100 shadow-sm p-8 text-center">
              {/* Success Icon */}
              <div className="mb-6">
                <div className="w-24 h-24 text-green-500 mx-auto flex items-center justify-center text-7xl">✓</div>
              </div>

              {/* Success Message */}
              <h1 className="text-3xl font-black text-gray-900 mb-4">
                {t('checkout:success.title')}
              </h1>
              <p className="text-lg text-gray-600 mb-8 font-medium">
                {t('checkout:success.thanks')}
              </p>

              {/* Next Steps */}
              <div className="bg-blue-50 border-2 border-blue-100 p-6 mb-8 text-right">
                <h2 className="text-xl font-black text-gray-900 mb-4">
                {t('checkout:success.whatsNext')}
              </h2>
              <ol className="list-decimal list-inside space-y-2 text-gray-700 font-medium">
                <li>{t('checkout:success.step1')}</li>
                <li>{t('checkout:success.step2')}</li>
                <li>{t('checkout:success.step3')}</li>
                <li>{t('checkout:success.step4')}</li>
              </ol>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                variant="primary"
                className="px-6 py-3 text-lg"
                onClick={() => navigate(nextStartPath)}
                disabled={waitingForProduct}
              >
                {waitingForProduct
                  ? t('checkout:success.verifying')
                  : isBookProduct
                    ? t('checkout:success.startNow')
                    : requiresShipping
                      ? t('checkout:success.addShippingAddress')
                      : t('checkout:success.startNow')}
              </Button>
              <Link to="/dashboard">
                <Button variant="secondary" className="px-6 py-3 text-lg">
                  {t('common:nav.dashboard')}
                </Button>
              </Link>
            </div>

            {/* Order Details */}
            <div className="mt-8 pt-8 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                {t('checkout:success.orderNumber')} <span className="font-mono">{orderId}</span>
              </p>
            </div>
          </div>
        ) : isPaymentFailed || hasTimedOut ? (
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="mb-6">
              <div className="w-24 h-24 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto text-5xl font-black">
                !
              </div>
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {isPaymentFailed
                ? t('checkout:success.paymentFailedTitle')
                : t('checkout:success.verificationDelayedTitle')}
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              {isPaymentFailed
                ? t('checkout:success.paymentFailedDesc')
                : t('checkout:success.verificationDelayedDesc')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {productId && (
                <Button
                  variant="primary"
                  className="px-6 py-3 text-lg"
                  onClick={() => navigate(`/checkout/${productId}`)}
                >
                  {t('checkout:success.tryPaymentAgain')}
                </Button>
              )}
              <Link to="/dashboard">
                <Button variant="secondary" className="px-6 py-3 text-lg">
                  {t('common:nav.dashboard')}
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="mb-6">
              <div className="w-24 h-24 rounded-full bg-yellow-100 flex items-center justify-center mx-auto">
                <span className="text-4xl">⏳</span>
              </div>
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {t('checkout:success.processingPayment')}
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              {t('checkout:success.verifyingDesc')}
            </p>

            <div className="animate-pulse bg-gray-100 h-2 w-full rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full w-1/2"></div>
            </div>
          </div>
        )}
        </Container>
      </main>
    </PageLayout>
  )
}

export default PaymentSuccessPage
