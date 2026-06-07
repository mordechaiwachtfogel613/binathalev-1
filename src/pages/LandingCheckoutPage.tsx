import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'

import { getLandingPage, getLandingPageHtml, startGuestCheckout, storeGuestToken } from '@/api/landing'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import {
  UploadedLandingPageRenderer,
  type BhlCheckoutSubmitPayload,
} from '@/components/landing/UploadedLandingPageRenderer'
import { ErrorBoundary } from '@/components/ErrorBoundary'

function LandingCheckoutPageInner(): JSX.Element {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation(['landing', 'common', 'errors'])
  const lang = i18n.language?.startsWith('he') ? 'he' : 'en'
  const { handleError } = useErrorHandler()

  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const turnstileContainerRef = useRef<HTMLDivElement>(null)
  const turnstileWidgetIdRef = useRef<string | null>(null)

  // Load Cloudflare Turnstile script (explicit render mode)
  useEffect(() => {
    if (!turnstileSiteKey) return
    if (!document.getElementById('cf-turnstile-script')) {
      const script = document.createElement('script')
      script.id = 'cf-turnstile-script'
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
  }, [turnstileSiteKey])

  // Render Turnstile widget once the script is ready and the container is mounted
  useEffect(() => {
    if (!turnstileSiteKey || !turnstileContainerRef.current) return
    if (turnstileWidgetIdRef.current) return

    const tryRender = () => {
      if (!window.turnstile || !turnstileContainerRef.current) return
      turnstileWidgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: turnstileSiteKey,
        callback: (token: string) => setCaptchaToken(token),
        'expired-callback': () => setCaptchaToken(null),
        'error-callback': () => setCaptchaToken(null),
        language: lang,
      })
    }

    if (window.turnstile) {
      tryRender()
      return undefined
    }

    const intervalId = setInterval(() => {
      if (window.turnstile) {
        clearInterval(intervalId)
        tryRender()
      }
    }, 100)

    return () => {
      clearInterval(intervalId)
      if (window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.remove(turnstileWidgetIdRef.current)
        turnstileWidgetIdRef.current = null
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnstileSiteKey, lang])

  const {
    data: page,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['landing-page', slug],
    queryFn: () => getLandingPage(slug!),
    enabled: !!slug,
    retry: false,
  })

  const { data: htmlContent, isLoading: isHtmlLoading, isError: isHtmlError } = useQuery({
    queryKey: ['landing-html', slug],
    queryFn: () => getLandingPageHtml(slug!),
    enabled: !!slug && !!page,
    staleTime: 10 * 60 * 1000,
    retry: false,
  })

  const mutation = useMutation({
    mutationFn: (data: { fullName: string; email: string }) =>
      startGuestCheckout(
        slug!,
        { fullName: data.fullName, email: data.email, acceptTerms: true },
        captchaToken ?? undefined,
      ),
    onSuccess: (result) => {
      storeGuestToken(result.orderId, result.guestToken, Number(result.expiresAt))
      navigate(
        `/landing-checkout/payment?order_id=${result.orderId}&slug=${slug ?? ''}${result.existingAccount ? '&existing=1' : ''}`,
      )
    },
    onError: (err) => {
      handleError(err)
      if (window.turnstile && turnstileWidgetIdRef.current) {
        window.turnstile.reset(turnstileWidgetIdRef.current)
      }
      setCaptchaToken(null)
    },
  })

  const handleHtmlFormSubmit = useCallback(
    (payload: BhlCheckoutSubmitPayload): void => {
      mutation.mutate({ fullName: payload.fullName, email: payload.email })
    },
    [mutation],
  )

  useEffect(() => {
    document.title = page
      ? (page.productTitle[lang as 'he' | 'en'] ?? t('landing:defaultTitle'))
      : t('landing:defaultTitle')
  }, [page, lang, t])

  if (isLoading || (!!page && isHtmlLoading)) {
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
      </div>
    )
  }

  if (isError || !page || isHtmlError || !htmlContent) {
    return (
      <div className="flex items-center justify-center min-h-screen" dir="rtl">
        <p className="text-gray-600">{t('landing:notFound')}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen" dir="rtl">
      {/* Turnstile rendered outside the iframe so the user can complete the challenge */}
      {turnstileSiteKey && (
        <div className="flex justify-center py-2">
          <div ref={turnstileContainerRef} />
        </div>
      )}
      <UploadedLandingPageRenderer
        htmlContent={htmlContent}
        onCheckoutSubmit={handleHtmlFormSubmit}
        checkoutPending={mutation.isPending}
      />
    </div>
  )
}

export default function LandingCheckoutPage(): JSX.Element {
  return (
    <ErrorBoundary>
      <LandingCheckoutPageInner />
    </ErrorBoundary>
  )
}
