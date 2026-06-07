import { useParams, Link, Navigate } from 'react-router-dom'
import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { getDiagnosisResult, getDiagnosis, getDownloadUrl, getBookOrderStatus } from '@/api/diagnosis'
import { getProductById } from '@/api/products'
import { createShare, listDiagnosisShares } from '@/api/shares'
import ShareMenu from '@/components/ShareMenu'
import { PresentationViewer } from '@/components/PresentationViewer'
import SummaryCardsPanel from '@/components/SummaryCardsPanel'
import { Button, PageLayout } from '@/components/ui'
import { parseSlides } from '@/utils/parseSlides'
import { Download, Share2, Clock, Truck, ExternalLink } from 'lucide-react'

function DiagnosisResultPage() {
  const { diagnosisId } = useParams<{ diagnosisId: string }>()
  const { t, i18n } = useTranslation(['diagnosis', 'common'])
  const { handleError } = useErrorHandler()
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [shareUrl, setShareUrl] = useState<string | undefined>(undefined)
  const [creatingShare, setCreatingShare] = useState(false)

  const handleOpenShare = async () => {
    if (!diagnosisId) return
    if (shareUrl) {
      setShowShareMenu(true)
      return
    }
    setCreatingShare(true)
    try {
      // Reuse existing active share link if one exists
      const existing = await listDiagnosisShares(diagnosisId)
      const activeShare = existing.find(s => !s.revoked_at && (!s.expires_at || new Date(s.expires_at) > new Date()))
      if (activeShare) {
        setShareUrl(activeShare.share_url)
      } else {
        const share = await createShare({ diagnosis_run_id: diagnosisId, permissions: 'view_only' })
        setShareUrl(share.share_url)
      }
      setShowShareMenu(true)
    } catch (error) {
      handleError(error)
    } finally {
      setCreatingShare(false)
    }
  }

  const { data: diagnosis, isLoading: loadingDiagnosis } = useQuery({
    queryKey: ['diagnosis', diagnosisId],
    queryFn: () => getDiagnosis(diagnosisId!),
    enabled: !!diagnosisId,
    staleTime: 60 * 1000, // 1 minute — status is stable once completed
  })

  const { data: result, isLoading: loadingResult, error } = useQuery({
    queryKey: ['diagnosis-result', diagnosisId],
    queryFn: () => getDiagnosisResult(diagnosisId!),
    enabled: !!diagnosisId && diagnosis?.status === 'completed',
    staleTime: Infinity, // result is immutable once generated
  })

  const { data: product } = useQuery({
    queryKey: ['product', diagnosis?.product_id],
    queryFn: () => getProductById(diagnosis!.product_id),
    enabled: !!diagnosis?.product_id,
  })

  const isBookLayout = product?.result_layout === 'book'

  const { data: bookOrder } = useQuery({
    queryKey: ['book-order', diagnosisId],
    queryFn: () => getBookOrderStatus(diagnosisId!),
    enabled: !!diagnosisId && isBookLayout,
    retry: false,
  })

  // Book products: the analysis is printed only inside the physical book.
  // The dedicated status page (with shipping timeline + cover preview) is
  // the canonical destination — redirect once the layout is known.
  if (isBookLayout && diagnosisId) {
    return <Navigate to={`/diagnosis/${diagnosisId}/book-status`} replace />
  }

  const slides = useMemo(() => {
    if (!result?.result_json) return []
    return parseSlides(result.result_json)
  }, [result])

  const handleDownload = async () => {
    if (!diagnosisId) return
    try {
      const downloadData = await getDownloadUrl(diagnosisId)
      window.open(downloadData.download_url, '_blank')
    } catch (error) {
      handleError(error)
    }
  }

  const getBookStatusLabel = (statusValue: string): string => {
    const knownStatuses: Record<string, string> = {
      pending: t('diagnosis:result.bookStatus.pending'),
      printed: t('diagnosis:result.bookStatus.printed'),
      shipped: t('diagnosis:result.bookStatus.shipped'),
      delivered: t('diagnosis:result.bookStatus.delivered'),
      failed: t('diagnosis:result.bookStatus.failed'),
    }
    return knownStatuses[statusValue] ?? statusValue
  }

  const dir = i18n.language === 'he' ? 'rtl' : 'ltr'

  if (!diagnosisId) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('diagnosis:result.missingId')}</p>
            <Link to="/dashboard" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">
              {t('diagnosis:result.toDashboard')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (loadingDiagnosis || loadingResult) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500 font-medium">{t('diagnosis:result.loadingResults')}</p>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (error || !result) {
    return (
      <PageLayout noFooter>
        <div className="flex items-center justify-center py-20" dir={dir}>
          <div className="text-center">
            <p className="text-red-600 font-semibold mb-4">{t('diagnosis:result.loadError')}</p>
            <Link to="/dashboard" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">
              {t('diagnosis:result.toDashboard')}
            </Link>
          </div>
        </div>
      </PageLayout>
    )
  }

  const resultData = result.result_json

  // Calculate processing time
  const completedDate = diagnosis?.completed_at ? new Date(diagnosis.completed_at) : null
  const createdDate = diagnosis?.created_at ? new Date(diagnosis.created_at) : null
  const processingMinutes = completedDate && createdDate
    ? Math.round((completedDate.getTime() - createdDate.getTime()) / 60000)
    : null

  return (
    <PageLayout>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('diagnosis:result.yourReport')}
          </h1>
          {processingMinutes && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="w-4 h-4" />
              <span>{t('diagnosis:result.completedIn', { minutes: processingMinutes })}</span>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <Button
            variant="primary"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={handleDownload}
          >
            {t('diagnosis:result.downloadPdf')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={creatingShare}
            icon={<Share2 className="w-4 h-4" />}
            onClick={handleOpenShare}
            disabled={creatingShare}
          >
            {t('diagnosis:result.shareWithFriends')}
          </Button>
        </div>

        {/* Share Menu Modal */}
        {showShareMenu && (
          <ShareMenu
            diagnosisId={diagnosisId!}
            shareUrl={shareUrl}
            title={diagnosis?.product_title || t('diagnosis:result.myDiagnosis')}
            onClose={() => setShowShareMenu(false)}
          />
        )}

        {isBookLayout && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-3 text-amber-900 font-semibold">
              <Truck className="w-4 h-4" />
              {t('diagnosis:result.bookOrderTitle')}
            </div>
            <p className="text-amber-900 mb-2">
              {bookOrder
                ? t('diagnosis:result.bookStatusLine', { status: getBookStatusLabel(bookOrder.status) })
                : t('diagnosis:result.bookStatusWaiting')}
            </p>
            {bookOrder?.tracking_url && (
              <a
                href={bookOrder.tracking_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                <ExternalLink className="w-4 h-4" />
                {t('diagnosis:result.trackShipment')}
              </a>
            )}
            {bookOrder?.failure_reason && (
              <p className="text-sm text-red-600 mt-2">{bookOrder.failure_reason}</p>
            )}
          </div>
        )}

        {isBookLayout && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-3">{t('diagnosis:result.bookViewerTitle')}</h2>
            <p className="text-sm text-gray-600 mb-4">{t('diagnosis:result.bookViewerSubtitle')}</p>
            {result.book_presentation_url ? (
              <iframe
                src={result.book_presentation_url}
                className="w-full h-[680px] rounded-lg border border-gray-200"
                title={t('diagnosis:result.bookViewerTitle')}
              />
            ) : (
              <div className="text-gray-500 text-sm">{t('diagnosis:result.bookPreparing')}</div>
            )}
          </div>
        )}

        {/* Presentation View */}
        {!isBookLayout && slides.length > 0 && (
          <PresentationViewer slides={slides} isRtl={i18n.language === 'he'} />
        )}

        {/* Summary Cards for Sharing */}
        {product?.show_summary_cards === true && (
          <SummaryCardsPanel diagnosisId={diagnosisId} />
        )}

        {/* Fallback: List View for non-slide results */}
        {!isBookLayout && slides.length === 0 && resultData && (
          <div className="space-y-8">
            {/* Summary */}
            {resultData.summary && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {t('diagnosis:result.yourEssence')}
                </h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {resultData.summary}
                </p>
              </div>
            )}

            {/* Traits */}
            {resultData.traits && resultData.traits.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {t('diagnosis:result.yourTraits')}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resultData.traits.map((trait: any, index: number) => (
                    <div key={index} className="border border-gray-200 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-gray-900">{trait.name}</h3>
                        <span className="text-sm font-bold text-blue-600">{trait.score}/10</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 mb-3">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                          style={{ width: `${(trait.score / 10) * 100}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-600">{trait.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {resultData.recommendations && resultData.recommendations.length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  {t('diagnosis:result.recommendations')}
                </h2>
                <ul className="space-y-3">
                  {resultData.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex gap-3 items-start">
                      <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <p className="text-gray-700">{rec}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Created at footer */}
        <div className="mt-10 pt-6 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-400">
            {t('diagnosis:result.createdAt')} {new Date(result.created_at).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US')}
          </p>
        </div>
      </main>

    </PageLayout>
  )
}

export default DiagnosisResultPage
