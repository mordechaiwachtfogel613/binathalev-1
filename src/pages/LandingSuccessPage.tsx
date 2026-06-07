/**
 * LandingSuccessPage — post-payment landing for the guest-checkout flow.
 *
 * Shown after the Nedarim webhook flips the order to PAID.
 * If existing_account=1 the user is told to log in to access their purchase.
 * Otherwise a "create your account" CTA is shown.
 */
import { useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle } from 'lucide-react'
import { clearGuestToken } from '@/api/landing'
import { Container, Button } from '@/components/ui'
import { ErrorBoundary } from '@/components/ErrorBoundary'

export const PENDING_ORDER_CLAIM_KEY = 'binat-halev-pending-order-claim'

function LandingSuccessPageInner(): JSX.Element {
  const [searchParams] = useSearchParams()
  const { t } = useTranslation(['landing', 'common'])
  const orderId = searchParams.get('order_id')
  const isExistingAccount = searchParams.get('existing') === '1'

  // Persist the order so AuthCallbackPage can claim it after social login,
  // even if the user logs in with a different Google account than they purchased with.
  if (orderId) sessionStorage.setItem(PENDING_ORDER_CLAIM_KEY, orderId)
  // Token no longer needed — clear it
  if (orderId) clearGuestToken(orderId)

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white" dir="rtl">
      <Container>
        <div className="max-w-md mx-auto py-20 text-center space-y-6">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto" />

          <h1 className="text-3xl font-bold text-gray-900">
            {t('landing:success.title')}
          </h1>

          <p className="text-gray-600 text-lg">
            {t('landing:success.subtitle')}
          </p>

          {isExistingAccount ? (
            <>
              <p className="text-sm text-gray-500">{t('landing:success.existingAccountNote')}</p>
              <Link to="/login">
                <Button variant="primary">{t('landing:success.loginCta')}</Button>
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-500">{t('landing:success.registerNote')}</p>
              <Link to="/register">
                <Button variant="primary">{t('landing:success.registerCta')}</Button>
              </Link>
            </>
          )}

          <p className="text-xs text-gray-400">{t('landing:success.emailNote')}</p>
        </div>
      </Container>
    </div>
  )
}

export default function LandingSuccessPage(): JSX.Element {
  return (
    <ErrorBoundary>
      <LandingSuccessPageInner />
    </ErrorBoundary>
  )
}
