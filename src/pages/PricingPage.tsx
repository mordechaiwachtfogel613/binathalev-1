import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useConfirmDialog } from '@/hooks/useConfirmDialog'
import { useToast } from '@/contexts/ToastContext'
import { parseApiError } from '@/api/errors'
import { useAuth } from '@/contexts/AuthContext'
import { useModal } from '@/contexts/ModalContext'
import {
  getSubscriptionPlans,
  getMySubscription,
  createSubscription,
  cancelSubscription,
  type SubscriptionPlan,
} from '@/api/subscriptions'
import { validateCoupon, type CouponValidateResponse } from '@/api/coupons'
import { Container, Button, ConfirmDialog, PageLayout } from '@/components/ui'
import { formatPrice } from '@/utils/formatPrice'
import {
  Check,
  Sparkles,
  Loader2,
  Tag,
  X,
  CheckCircle,
  Crown,
  Infinity,
  ArrowLeft,
  Gift,
} from 'lucide-react'

export default function PricingPage() {
  const { t, i18n } = useTranslation(['pricing', 'common'])
  const { user } = useAuth()
  const { openLoginModal } = useModal()
  const { handleError } = useErrorHandler()
  const toast = useToast()
  const { dialogProps: cancelDialogProps, confirm: confirmCancel } = useConfirmDialog()

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidateResponse | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false)
  const [subscribeSuccess, setSubscribeSuccess] = useState(false)

  // ─── Data ─────────────────────────────────────────
  const { data: plans = [], isLoading: loadingPlans } = useQuery({
    queryKey: ['subscription-plans', i18n.language],
    queryFn: getSubscriptionPlans,
  })

  const { data: mySub, isLoading: loadingSub, refetch: refetchSub } = useQuery({
    queryKey: ['my-subscription'],
    queryFn: getMySubscription,
    enabled: !!user,
  })

  // ─── Subscribe mutation ───────────────────────────
  const subscribeMutation = useMutation({
    mutationFn: createSubscription,
    onSuccess: () => {
      setSubscribeSuccess(true)
      refetchSub()
      setTimeout(() => setSubscribeSuccess(false), 5000)
    },
    onError: (err: unknown) => {
      handleError(err)
    },
  })

  // ─── Cancel mutation ──────────────────────────────
  const cancelMutation = useMutation({
    mutationFn: (subId: string) => cancelSubscription(subId),
    onSuccess: () => {
      refetchSub()
      toast.success(t('pricing:subscription.cancelSuccess'))
    },
    onError: (err: unknown) => {
      handleError(err)
    },
  })

  // ─── Coupon validation ────────────────────────────
  const handleValidateCoupon = async () => {
    const code = couponInput.trim()
    if (!code) return
    setCouponError(null)
    setIsValidatingCoupon(true)
    try {
      const result = await validateCoupon({ code })
      if (result.valid) {
        setAppliedCoupon(result)
        setCouponError(null)
      } else {
        setAppliedCoupon(null)
        setCouponError(result.message || t('pricing:coupon.invalid'))
      }
    } catch (err: unknown) {
      setAppliedCoupon(null)
      const apiErr = parseApiError(err)
      setCouponError(t(apiErr.messageKey, { ns: 'errors', defaultValue: t('pricing:coupon.error') }))
    } finally {
      setIsValidatingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponError(null)
  }

  // ─── Subscribe ────────────────────────────────────
  const handleSubscribe = (plan: SubscriptionPlan) => {
    if (!user) {
      openLoginModal(`/pricing`)
      return
    }
    subscribeMutation.mutate({
      plan_id: plan.id,
      coupon_code: appliedCoupon?.preview?.coupon_code || undefined,
    })
  }

  // ─── Cancel ───────────────────────────────────────
  const handleCancel = async () => {
    if (!mySub) return
    const ok = await confirmCancel({
      title: t('pricing:subscription.cancelConfirm'),
      destructive: true,
    })
    if (!ok) return
    cancelMutation.mutate(mySub.id)
  }

  const isRtl = i18n.language === 'he'

  return (
    <PageLayout noFooter wrapperClassName="min-h-screen bg-gradient-to-b from-blue-50 via-white to-purple-50 flex flex-col">

      <main className="py-16">
        <Container className="max-w-6xl">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-black text-gray-900 mb-3">
              {t('pricing:title')}
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {t('pricing:subtitle')}
            </p>
          </div>

          {/* Success banner */}
          {subscribeSuccess && (
            <div className="mb-8 bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <p className="text-green-800 font-bold text-lg">{t('pricing:subscription.success')}</p>
            </div>
          )}

          {/* Active subscription card */}
          {mySub && (
            <div className="mb-10 bg-white border-2 border-indigo-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <Crown className="w-6 h-6 text-indigo-600" />
                <h2 className="text-lg font-bold text-indigo-900">{t('pricing:subscription.active')}</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">תוכנית:</span>
                  <span className="font-bold text-gray-900 mr-2">{mySub.plan.name}</span>
                </div>
                <div>
                  {mySub.diagnostics_remaining === -1
                    ? <span className="font-bold text-indigo-600">{t('pricing:subscription.remainingUnlimited')}</span>
                    : <span className="font-bold text-indigo-600">{t('pricing:subscription.remaining', { count: mySub.diagnostics_remaining })}</span>
                  }
                </div>
                <div>
                  <span className="text-gray-500">
                    {t('pricing:subscription.period', {
                      start: new Date(mySub.current_period_start).toLocaleDateString(isRtl ? 'he-IL' : 'en-US'),
                      end: new Date(mySub.current_period_end).toLocaleDateString(isRtl ? 'he-IL' : 'en-US'),
                    })}
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <button
                  onClick={handleCancel}
                  disabled={cancelMutation.isPending}
                  className="text-sm text-red-500 hover:text-red-700 font-medium"
                >
                  {cancelMutation.isPending ? '...' : t('pricing:cancelPlan')}
                </button>
              </div>
            </div>
          )}

          {/* Plans grid */}
          {loadingPlans || loadingSub ? (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto mb-3" />
              <p className="text-gray-600">{t('pricing:loadingPlans')}</p>
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-16 text-gray-500">{t('pricing:noPlans')}</div>
          ) : (
            <div className={`grid grid-cols-1 ${plans.length === 2 ? 'md:grid-cols-2 max-w-3xl' : 'md:grid-cols-3'} gap-6 mx-auto`}>
              {plans.map((plan, index) => {
                const isPopular = index === 1 && plans.length >= 2
                const isCurrentPlan = mySub?.plan.slug === plan.slug
                return (
                  <div
                    key={plan.id}
                    className={`relative bg-white rounded-2xl shadow-sm border-2 transition-all flex flex-col
                      ${isPopular ? 'border-indigo-400 shadow-lg scale-[1.02]' : 'border-gray-100'}
                      ${isCurrentPlan ? 'ring-2 ring-green-400' : ''}
                      hover:shadow-md`}
                  >
                    {/* Popular badge */}
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-indigo-600 text-white text-xs font-bold px-4 py-1 rounded-full flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          {t('pricing:popular')}
                        </span>
                      </div>
                    )}

                    {/* Current plan badge */}
                    {isCurrentPlan && (
                      <div className="absolute -top-3 right-4">
                        <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                          {t('pricing:currentPlan')}
                        </span>
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                      {plan.description && (
                        <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                      )}

                      {/* Price */}
                      <div className="mt-5 mb-6">
                        <span className="text-4xl font-black text-gray-900">
                          {formatPrice(plan.monthly_price_cents, plan.currency, i18n.language)}
                        </span>
                        <span className="text-gray-500 text-sm mr-1">
                          {t('pricing:perMonth')}
                        </span>
                        {plan.currency !== 'ILS' && (
                          <p className="text-xs text-gray-400 mt-1">
                            {t('pricing:chargedInILS')}
                          </p>
                        )}
                      </div>

                      {/* Diagnostics */}
                      <div className="flex items-center gap-2 mb-4 text-sm font-medium text-indigo-600">
                        {plan.diagnostics_per_month === -1 ? (
                          <><Infinity className="w-4 h-4" /> {t('pricing:unlimited')}</>
                        ) : (
                          t('pricing:diagnosticsPerMonth', { count: plan.diagnostics_per_month })
                        )}
                      </div>

                      {/* Features */}
                      {plan.features && plan.features.length > 0 && (
                        <ul className="space-y-2 mb-6 flex-1">
                          {plan.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                              <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                              {f}
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Subscribe button */}
                      <div className="mt-auto pt-4">
                        {isCurrentPlan ? (
                          <div className="w-full text-center py-3 rounded-xl bg-green-50 text-green-700 font-bold text-sm">
                            <CheckCircle className="w-4 h-4 inline-block ml-1" />
                            {t('pricing:currentPlan')}
                          </div>
                        ) : (
                          <Button
                            onClick={() => {
                              setSelectedPlanId(plan.id)
                              handleSubscribe(plan)
                            }}
                            disabled={subscribeMutation.isPending || !!mySub}
                            variant="primary"
                            className={`w-full py-3 rounded-xl font-bold ${isPopular ? 'bg-indigo-600 hover:bg-indigo-700' : ''}`}
                          >
                            {subscribeMutation.isPending && selectedPlanId === plan.id ? (
                              <><Loader2 className="w-4 h-4 animate-spin inline-block ml-1" /> {t('pricing:subscription.subscribing')}</>
                            ) : !user ? (
                              t('pricing:loginToSubscribe')
                            ) : (
                              t('pricing:subscribe')
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Coupon section */}
          <div className="mt-12 max-w-md mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                <Tag className="w-4 h-4" />
                {t('pricing:coupon.title')}
              </h3>

              {appliedCoupon?.valid ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="font-bold text-green-800 text-sm">
                      {t('pricing:coupon.applied', { code: appliedCoupon.preview?.coupon_code })}
                    </span>
                  </div>
                  <button
                    onClick={handleRemoveCoupon}
                    className="text-green-600 hover:text-red-500 transition-colors p-1"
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
                      onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(null) }}
                      onKeyDown={(e) => e.key === 'Enter' && handleValidateCoupon()}
                      placeholder={t('pricing:coupon.placeholder')}
                      className={`flex-1 px-3 py-2 border-2 rounded-lg text-sm font-medium outline-none transition-colors
                        ${couponError ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-indigo-500'}`}
                      disabled={isValidatingCoupon}
                    />
                    <Button
                      onClick={handleValidateCoupon}
                      disabled={!couponInput.trim() || isValidatingCoupon}
                      variant="primary"
                      className="px-4 py-2 text-sm whitespace-nowrap"
                    >
                      {isValidatingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : t('pricing:coupon.apply')}
                    </Button>
                  </div>
                  {couponError && <p className="text-red-500 text-xs font-medium mt-2">{couponError}</p>}
                </div>
              )}
            </div>
          </div>

          {/* Redeem package coupon + browse products */}
          <div className="mt-8 flex flex-col items-center gap-4 text-center">
            <div className="flex items-center gap-4">
              <Link
                to="/redeem"
                className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
              >
                <Gift className="w-4 h-4" />
                {t('pricing:redeem.title')}
              </Link>
              <span className="text-gray-300">|</span>
              <Link
                to="/products"
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800 font-medium transition-colors"
              >
                {t('pricing:browseProducts')}
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </Container>
      </main>
      <ConfirmDialog {...cancelDialogProps} />
    </PageLayout>
  )
}
