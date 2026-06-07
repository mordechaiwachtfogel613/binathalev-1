import { useParams, Link } from 'react-router-dom'
import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getSharedResult, buildShareUrl } from '@/api/shares'
import { PageLayout } from '@/components/ui'
import { PresentationViewer } from '@/components/PresentationViewer'
import { parseSlides } from '@/utils/parseSlides'
import { Share2, Check, Sparkles } from 'lucide-react'

export default function SharedResultPage() {
  const { shareToken } = useParams<{ shareToken: string }>()
  const [copied, setCopied] = useState(false)
  const { t, i18n } = useTranslation(['share', 'common'])

  const { data: sharedResult, isLoading, error } = useQuery({
    queryKey: ['shared-result', shareToken],
    queryFn: () => getSharedResult(shareToken!),
    enabled: !!shareToken,
    retry: false,
    staleTime: Infinity, // shared result is immutable
  })

  const slides = useMemo(() => {
    if (!sharedResult?.result_json) return []
    return parseSlides(sharedResult.result_json)
  }, [sharedResult])

  const handleCopyLink = async () => {
    const url = shareToken ? buildShareUrl(shareToken) : window.location.href
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }


  if (!shareToken) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-red-600 mb-4">{t('share:shared.invalidLink')}</p>
            <Link to="/" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
              {t('share:shared.toHomePage')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-500 font-medium">{t('share:shared.loading')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (error) {
    const errorMessage = (error as any)?.response?.data?.detail || t('share:shared.loadError')
    return (
      <PageLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center max-w-md mx-auto p-6">
            <div className="text-6xl mb-4">🔒</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('share:shared.noAccess')}</h1>
            <p className="text-red-600 mb-6">{errorMessage}</p>
            <Link to="/" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 inline-block">
              {t('share:shared.toHomePage')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (!sharedResult) return null

  const resultData = sharedResult.result_json
  const ownerName = sharedResult.owner_name
  const productPath = sharedResult.product_id ? `/products/${sharedResult.product_id}` : '/products'

  return (
    <PageLayout>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            {ownerName ? t('share:shared.ownerTitle', { name: ownerName }) : t('share:shared.diagnosisResults')}
          </h1>
          <p className="text-gray-500 font-medium">{sharedResult.product_title}</p>
          <p className="text-sm text-gray-400 mt-0.5">
            {t('share:shared.date')}{' '}
            {new Date(sharedResult.diagnosis_date).toLocaleDateString(
              i18n.language === 'he' ? 'he-IL' : 'en-US'
            )}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          {sharedResult.presentation_url && sharedResult.permissions === 'view_download' && (
            <button
              onClick={() => window.open(sharedResult.presentation_url!, '_blank')}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors"
            >
              {t('share:shared.downloadPdf')}
            </button>
          )}
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 rounded-lg font-semibold text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4" />}
            {copied ? t('share:menu.copied') : t('share:shared.share')}
          </button>
        </div>

        {/* Presentation slides */}
        {slides.length > 0 && (
          <PresentationViewer slides={slides} isRtl={i18n.language === 'he'} />
        )}

        {/* Fallback list view */}
        {slides.length === 0 && resultData && (
          <div className="space-y-8">
            {resultData.summary && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('share:shared.summary')}</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{resultData.summary}</p>
              </div>
            )}

            {resultData.emotional_state && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('share:shared.emotionalState')}</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{resultData.emotional_state}</p>
              </div>
            )}

            {resultData.key_findings?.length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('share:shared.keyFindings')}</h2>
                <ul className="space-y-2">
                  {resultData.key_findings.map((f: string, i: number) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span className="text-gray-700">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {resultData.recommendations?.length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('share:shared.recommendations')}</h2>
                <ul className="space-y-3">
                  {resultData.recommendations.map((rec: string, i: number) => (
                    <li key={i} className="flex gap-3 items-start">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-gray-700">{rec}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {resultData.all_steps?.length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">{t('share:shared.detailedAnalysis')}</h2>
                <div className="space-y-6">
                  {resultData.all_steps.map((step: any, i: number) => (
                    <div key={i} className="border-s-4 border-purple-300 ps-4">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        {step.title || `${t('share:shared.step')} ${step.step_no}`}
                      </h3>
                      <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">{step.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* CTA Banner */}
        <div className="mt-12 rounded-2xl bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-100 p-8 text-center">
          <div className="flex justify-center mb-3">
            <Sparkles className="w-8 h-8 text-purple-500" />
          </div>
          <h2 className="text-2xl font-black text-gray-900 mb-2">{t('share:shared.ctaTitle')}</h2>
          <p className="text-gray-600 font-medium mb-6 max-w-md mx-auto">{t('share:shared.ctaDescription')}</p>
          <Link
            to={productPath}
            className="inline-block px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-lg rounded-xl shadow-md transition-colors"
          >
            {t('share:shared.ctaButton')}
          </Link>
        </div>
      </main>

    </PageLayout>
  )
}
