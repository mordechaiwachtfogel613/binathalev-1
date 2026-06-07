import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { redeemPackageCoupon, type RedeemPackageCouponResponse } from '@/api/coupons'
import { Container, Button, PageLayout } from '@/components/ui'
import {
  Gift,
  Loader2,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react'

export default function RedeemCouponPage() {
  const { t, i18n } = useTranslation(['pricing', 'common'])
  const navigate = useNavigate()
  const [couponInput, setCouponInput] = useState('')
  const [redeemResult, setRedeemResult] = useState<RedeemPackageCouponResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const isRtl = i18n.language === 'he'

  const redeemMutation = useMutation({
    mutationFn: redeemPackageCoupon,
    onSuccess: (data) => {
      setRedeemResult(data)
      setError(null)
    },
    onError: (err: any) => {
      setError(err?.response?.data?.detail || t('pricing:redeem.error'))
      setRedeemResult(null)
    },
  })

  const handleRedeem = () => {
    const code = couponInput.trim()
    if (!code) return
    setError(null)
    setRedeemResult(null)
    redeemMutation.mutate({ code })
  }

  return (
    <PageLayout noFooter wrapperClassName="min-h-screen bg-gradient-to-b from-purple-50 via-white to-blue-50 flex flex-col">

      <main className="py-16">
        <Container className="max-w-lg">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
              <Gift className="w-8 h-8 text-indigo-600" />
            </div>
            <h1 className="text-3xl font-black text-gray-900 mb-2">
              {t('pricing:redeem.title')}
            </h1>
            <p className="text-gray-600">
              {t('pricing:redeem.subtitle')}
            </p>
          </div>

          {/* Redeem form */}
          {!redeemResult?.success ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <label className="block text-sm font-bold text-gray-700 mb-2">
                {t('pricing:redeem.codeLabel')}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setError(null) }}
                  onKeyDown={(e) => e.key === 'Enter' && handleRedeem()}
                  placeholder={t('pricing:redeem.placeholder')}
                  className={`flex-1 px-4 py-3 border-2 rounded-xl text-base font-bold tracking-widest text-center outline-none transition-colors
                    ${error ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-indigo-500'}`}
                  disabled={redeemMutation.isPending}
                  autoFocus
                />
              </div>

              {error && (
                <div className="mt-3 flex items-start gap-2 text-red-600">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              <Button
                onClick={handleRedeem}
                disabled={!couponInput.trim() || redeemMutation.isPending}
                variant="primary"
                className="w-full mt-4 py-3 rounded-xl font-bold text-base"
              >
                {redeemMutation.isPending ? (
                  <><Loader2 className="w-5 h-5 animate-spin inline-block ms-2" /> {t('pricing:redeem.redeeming')}</>
                ) : (
                  <><Sparkles className="w-5 h-5 inline-block ms-2" /> {t('pricing:redeem.submit')}</>
                )}
              </Button>
            </div>
          ) : (
            /* Success result */
            <div className="bg-white rounded-2xl shadow-sm border-2 border-green-200 p-6 text-center">
              <div className="mx-auto w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-7 h-7 text-green-600" />
              </div>
              <h2 className="text-lg font-bold text-green-800 mb-2">
                {redeemResult.message || t('pricing:redeem.successMessage')}
              </h2>
              {redeemResult.entitlements_granted > 0 && (
                <p className="text-gray-600 mb-4">
                  {t('pricing:redeem.entitlements', { count: redeemResult.entitlements_granted })}
                </p>
              )}
              {redeemResult.expires_at && (
                <p className="text-sm text-gray-500 mb-4">
                  {t('pricing:redeem.expiresAt', {
                    date: new Date(redeemResult.expires_at).toLocaleDateString(isRtl ? 'he-IL' : 'en-US'),
                  })}
                </p>
              )}
              <div className="flex flex-col gap-3 mt-6">
                <Button
                  onClick={() => navigate('/dashboard')}
                  variant="primary"
                  className="w-full py-3 rounded-xl font-bold"
                >
                  {t('pricing:redeem.goToDashboard')}
                </Button>
                <button
                  onClick={() => { setRedeemResult(null); setCouponInput('') }}
                  className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  {t('pricing:redeem.redeemAnother')}
                </button>
              </div>
            </div>
          )}

          {/* Back link */}
          <div className="text-center mt-6">
            <Link
              to="/pricing"
              className="text-sm text-gray-500 hover:text-gray-700 font-medium inline-flex items-center gap-1"
            >
              <ArrowRight className="w-4 h-4" />
              {t('pricing:redeem.backToPricing')}
            </Link>
          </div>
        </Container>
      </main>
    </PageLayout>
  )
}
