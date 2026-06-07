import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getSummaryCards, regenerateSummaryCards } from '@/api/summaryCards'
import { Share2, RefreshCw } from 'lucide-react'
import type { SummaryCard } from '../../../shared/contracts/api'

interface SummaryCardsPanelProps {
  diagnosisId: string
}

function SummaryCardSkeleton(): JSX.Element {
  return (
    <div className="flex-shrink-0 w-64 bg-white rounded-xl shadow-md p-4 animate-pulse">
      <div className="space-y-2 flex-1 mb-4">
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-4/6" />
      </div>
      <div className="h-8 bg-gray-200 rounded mt-4" />
    </div>
  )
}

function getCardText(card: SummaryCard): string {
  const json = card.content_json
  if (!json) return ''
  // Look for a 'text' key first, then any string value in the object
  if (typeof json['text'] === 'string') return json['text'] as string
  const firstString = Object.values(json).find((v) => typeof v === 'string')
  return typeof firstString === 'string' ? firstString : ''
}

function CardItem({ card }: { card: SummaryCard }): JSX.Element {
  const { t } = useTranslation('diagnosis')

  const handleShare = async (): Promise<void> => {
    const shareUrl = `${window.location.origin}/shared-card/${card.id}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareUrl,
          url: shareUrl,
        })
      } catch {
        // User cancelled or error
        await navigator.clipboard.writeText(shareUrl)
      }
    } else {
      await navigator.clipboard.writeText(shareUrl)
    }
  }

  const text = getCardText(card)

  return (
    <div className="flex-shrink-0 w-64 bg-white rounded-xl shadow-md p-4 flex flex-col">
      {text && (
        <p className="text-sm text-gray-800 leading-relaxed flex-1 mb-4" dir="rtl">
          {text}
        </p>
      )}
      <button
        onClick={handleShare}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors mt-auto"
      >
        <Share2 className="w-4 h-4" />
        {t('summaryCards.shareCard')}
      </button>
    </div>
  )
}

const MAX_POLL_MS = 10 * 60 * 1000 // stop polling after 10 minutes
const BASE_INTERVAL_MS = 5_000
const MAX_INTERVAL_MS = 30_000

export default function SummaryCardsPanel({
  diagnosisId,
}: SummaryCardsPanelProps): JSX.Element {
  const { t } = useTranslation('diagnosis')
  const queryClient = useQueryClient()
  const pollingStartRef = useRef(Date.now())
  const attemptRef = useRef(0)
  const [generateState, setGenerateState] = useState<'idle' | 'loading' | 'queued' | 'error'>('idle')

  const { data, isLoading } = useQuery({
    queryKey: ['summaryCards', diagnosisId],
    queryFn: () => {
      attemptRef.current += 1
      return getSummaryCards(diagnosisId)
    },
    enabled: Boolean(diagnosisId),
    staleTime: Infinity, // once cards arrive they never change
    refetchInterval: (query) => {
      if (query.state.data?.items?.length) return false
      if (Date.now() - pollingStartRef.current > MAX_POLL_MS) return false
      // Exponential backoff: 5s → 7.5s → 11s → 17s → 25s → 30s (cap)
      return Math.min(BASE_INTERVAL_MS * Math.pow(1.5, attemptRef.current - 1), MAX_INTERVAL_MS)
    },
    refetchIntervalInBackground: false,
  })

  const handleGenerate = async (): Promise<void> => {
    setGenerateState('loading')
    try {
      await regenerateSummaryCards(diagnosisId)
      setGenerateState('queued')
      // Reset polling window so the query starts polling again
      pollingStartRef.current = Date.now()
      attemptRef.current = 0
      await queryClient.invalidateQueries({ queryKey: ['summaryCards', diagnosisId] })
    } catch {
      setGenerateState('error')
    }
  }

  if (isLoading) {
    return (
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('summaryCards.title')}
        </h2>
        <div className="flex gap-4 overflow-x-auto pb-2">
          <SummaryCardSkeleton />
          <SummaryCardSkeleton />
          <SummaryCardSkeleton />
        </div>
      </div>
    )
  }

  // Show cards if we have them
  if (data?.items?.length) {
    return (
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('summaryCards.title')}
        </h2>
        <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4">
          {data.items.map((card: SummaryCard) => (
            <CardItem key={card.id} card={card} />
          ))}
        </div>
      </div>
    )
  }

  // No cards — show empty state + generate button
  return (
    <div className="mb-8 bg-gray-50 rounded-lg p-6 text-center text-gray-500 space-y-3">
      <p>{t('summaryCards.noCards')}</p>
      {generateState === 'queued' && (
        <p className="text-sm text-green-600">{t('summaryCards.generateQueued')}</p>
      )}
      {generateState === 'error' && (
        <p className="text-sm text-red-500">{t('summaryCards.generateError')}</p>
      )}
      {generateState !== 'queued' && (
        <button
          onClick={handleGenerate}
          disabled={generateState === 'loading'}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${generateState === 'loading' ? 'animate-spin' : ''}`} />
          {generateState === 'loading' ? t('summaryCards.generating') : t('summaryCards.generateCards')}
        </button>
      )}
    </div>
  )
}
