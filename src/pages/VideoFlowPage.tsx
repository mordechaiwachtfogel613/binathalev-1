import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { listMyMedia } from '@/api/media'
import { PageLayout } from '@/components/ui'
import type { MediaAsset } from '@/api/media'
import { getProductById } from '@/api/products'
import type { VideoSlot } from '@/api/products'
import { createMockMedia } from '@/api/diagnosis'
import type { CreateDiagnosisRequest, MediaItemRequest } from '@/api/diagnosis'
import { useTranslation } from 'react-i18next'
import { useReturnToFlow } from '@/hooks/useReturnToFlow'
import VideoThumbnail from '@/components/VideoThumbnail'
import RecordVideoModal from '@/components/modals/RecordVideoModal'
import UploadVideoModal from '@/components/modals/UploadVideoModal'
import {
  Upload,
  Camera,
  CheckCircle,
  Play,
  Send,
  Eye,
  Volume2,
  Sun,
} from 'lucide-react'

function VideoFlowPage() {
  const navigate = useNavigate()
  const { handleError } = useErrorHandler()
  const [searchParams] = useSearchParams()
  const productId = searchParams.get('product_id')
  const orderId = searchParams.get('order_id')
  const mockMediaSeed = searchParams.get('mock_media_id')
  const { t, i18n } = useTranslation(['video', 'common'])
  const { getSavedState, saveFlowState } = useReturnToFlow()

  // Modal state
  const [showRecordModal, setShowRecordModal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Media selection state — maps slot_number → media_id
  const [selectedMediaPerSlot, setSelectedMediaPerSlot] = useState<Record<number, string>>({})
  const [activeSlotIndex, setActiveSlotIndex] = useState(0)

  // Completed media items per slot (from recordings/uploads in modals)
  const [completedMediaItems, setCompletedMediaItems] = useState<MediaItemRequest[]>([])

  const [mockFlowInitialized, setMockFlowInitialized] = useState(false)

  // ── Product & slots ─────────────────────────────────────────────
  const { data: product } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => getProductById(productId!),
    enabled: !!productId,
  })

  const videoSlots: VideoSlot[] = product?.video_slots?.length
    ? product.video_slots
    : [{ slot_number: 1, label: t('video:defaultSlotLabel') }]
  const totalSlots = videoSlots.length
  const currentSlot = videoSlots[activeSlotIndex] ?? videoSlots[0]

  // ── Previous media ──────────────────────────────────────────────
  const { data: allMedia, isLoading: loadingMedia } = useQuery({
    queryKey: ['my-media'],
    queryFn: listMyMedia,
  })

  const previousVideos = (allMedia ?? []).filter(
    (m) => m.status === 'completed' && m.content_type?.startsWith('video/')
  )

  // ── Navigate to dedicated diagnosis-creation page ───────────────
  const hasNavigatedRef = useRef(false)

  const startDiagnosis = (mediaItems: MediaItemRequest[]): void => {
    if (!productId || hasNavigatedRef.current) return
    hasNavigatedRef.current = true

    const isBook = product?.result_layout === 'book' || product?.requires_shipping === true
    const request: CreateDiagnosisRequest = {
      product_id: productId,
      order_id: orderId ?? undefined,
      media_items: mediaItems,
      delivery_type: 'wait_on_site',
      language: i18n.language === 'he' ? 'he' : 'en',
    }

    sessionStorage.setItem('binat-halev-pending-diagnosis', JSON.stringify({ request, isBookProduct: isBook }))
    navigate('/diagnosis/create', { state: { request, isBookProduct: isBook } })
  }

  // ── Restore flow state ──────────────────────────────────────────
  useEffect(() => {
    const { state } = getSavedState()
    if (state?.completedMediaItems) {
      setCompletedMediaItems(state.completedMediaItems)
      if (mockMediaSeed) {
        setMockFlowInitialized(true)
      }
    }
    if (state?.mediaItems) {
      const map: Record<number, string> = {}
      state.mediaItems.forEach((m) => {
        map[m.slot_number] = m.media_id
      })
      setSelectedMediaPerSlot(map)
    }
  }, [getSavedState, mockMediaSeed])

  useEffect(() => {
    if (!mockMediaSeed || !productId || !product || mockFlowInitialized) {
      return
    }

    let cancelled = false

    const initializeMockFlow = async () => {
      try {
        const mockItems = await Promise.all(
          videoSlots.map(async (slot, index) => {
            const mockId = index === 0 ? mockMediaSeed : crypto.randomUUID()
            const media = await createMockMedia(mockId)
            return {
              media_id: media.id,
              slot_number: slot.slot_number,
            }
          })
        )

        if (cancelled) {
          return
        }

        setSelectedMediaPerSlot({})
        setCompletedMediaItems(mockItems)
        saveFlowState({ completedMediaItems: mockItems, productId })
        setMockFlowInitialized(true)
        startDiagnosis(mockItems)
      } catch (error) {
        if (!cancelled) {
          setMockFlowInitialized(true)
          handleError(error)
        }
      }
    }

    initializeMockFlow()

    return () => {
      cancelled = true
    }
  }, [mockMediaSeed, productId, product, mockFlowInitialized, videoSlots, saveFlowState, t])

  // ── Derive "ready" state ────────────────────────────────────────
  const getMediaItemsForSlots = (): MediaItemRequest[] => {
    return videoSlots.map((slot) => {
      const fromModal = completedMediaItems.find((m) => m.slot_number === slot.slot_number)
      const fromSelection = selectedMediaPerSlot[slot.slot_number]
      return {
        media_id: fromModal?.media_id ?? fromSelection ?? '',
        slot_number: slot.slot_number,
      }
    })
  }

  const allMediaItems = getMediaItemsForSlots()
  const allSlotsReady = allMediaItems.every((m) => m.media_id)

  // ── Handlers ────────────────────────────────────────────────────
  const handleRecordingComplete = (mediaId: string): void => {
    const newItem: MediaItemRequest = { media_id: mediaId, slot_number: currentSlot.slot_number }
    const nextCompletedMediaItems = [
      ...completedMediaItems.filter((m) => m.slot_number !== currentSlot.slot_number),
      newItem,
    ]

    setCompletedMediaItems(nextCompletedMediaItems)
    saveFlowState({ completedMediaItems: nextCompletedMediaItems })
    setSelectedMediaPerSlot((prev) => {
      const copy = { ...prev }
      delete copy[currentSlot.slot_number]
      return copy
    })
    // Auto-advance to next slot, or submit directly if last slot
    if (activeSlotIndex < totalSlots - 1) {
      setActiveSlotIndex((i) => i + 1)
    } else if (productId) {
      const finalMediaItems = videoSlots.map((slot) => {
        const fromModal = nextCompletedMediaItems.find((m) => m.slot_number === slot.slot_number)
        const fromSelection = selectedMediaPerSlot[slot.slot_number]
        return {
          media_id: fromModal?.media_id ?? fromSelection ?? '',
          slot_number: slot.slot_number,
        }
      })
      if (finalMediaItems.every((m) => m.media_id)) {
        startDiagnosis(finalMediaItems)
      }
    }
  }

  const handleUploadComplete = (mediaId: string): void => {
    handleRecordingComplete(mediaId)
  }

  const handleSelectPrevious = (mediaId: string) => {
    const isDeselect = selectedMediaPerSlot[currentSlot.slot_number] === mediaId
    setSelectedMediaPerSlot((prev) => {
      const copy = { ...prev }
      if (copy[currentSlot.slot_number] === mediaId) {
        delete copy[currentSlot.slot_number]
      } else {
        copy[currentSlot.slot_number] = mediaId
      }
      return copy
    })
    setCompletedMediaItems((prev) => prev.filter((m) => m.slot_number !== currentSlot.slot_number))
    if (!isDeselect && productId) {
      const nextCompleted = completedMediaItems.filter((m) => m.slot_number !== currentSlot.slot_number)
      const finalMediaItems = videoSlots.map((slot) => {
        const fromModal = nextCompleted.find((m) => m.slot_number === slot.slot_number)
        const fromSelection = slot.slot_number === currentSlot.slot_number
          ? mediaId
          : selectedMediaPerSlot[slot.slot_number]
        return {
          media_id: fromModal?.media_id ?? fromSelection ?? '',
          slot_number: slot.slot_number,
        }
      })
      if (finalMediaItems.every((m) => m.media_id)) {
        startDiagnosis(finalMediaItems)
      }
    }
  }

  const handleSubmit = (): void => {
    if (!productId || !allSlotsReady) return
    startDiagnosis(allMediaItems)
  }

  const isSlotReady = (slotNum: number) => {
    return (
      completedMediaItems.some((m) => m.slot_number === slotNum) ||
      !!selectedMediaPerSlot[slotNum]
    )
  }

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

  return (
    <PageLayout>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Page title */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {product?.title || t('video:pageTitle')}
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto">
            {t('video:pageSubtitle')}
          </p>
        </div>

        {/* Multi-slot note */}
        {totalSlots > 1 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8 text-center">
            <p className="text-blue-800 text-sm">
              {t('video:multiSlotNote', { count: totalSlots })}
            </p>
          </div>
        )}

        {/* Slot tabs (multi-slot) */}
        {totalSlots > 1 && (
          <div className="flex items-center gap-2 mb-6">
            {videoSlots.map((slot, idx) => (
              <button
                key={slot.slot_number}
                onClick={() => setActiveSlotIndex(idx)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  activeSlotIndex === idx
                    ? 'bg-blue-600 text-white'
                    : isSlotReady(slot.slot_number)
                    ? 'bg-green-100 text-green-700 border border-green-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {slot.label} {isSlotReady(slot.slot_number) ? '✓' : ''}
              </button>
            ))}
          </div>
        )}

        {/* Add your video card */}
        <div className="border border-gray-200 rounded-xl p-8 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            {t('video:addYourVideo')}
          </h2>

          {/* Previous videos section */}
          {previousVideos.length > 0 && (
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                {t('video:previousVideos')}
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                {t('video:previousVideosDesc')}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {previousVideos.map((media) => {
                  const isSelected = selectedMediaPerSlot[currentSlot.slot_number] === media.id
                  return (
                    <VideoCard
                      key={media.id}
                      media={media}
                      isSelected={isSelected}
                      onSelect={() => handleSelectPrevious(media.id)}
                      formatDate={formatDate}
                    />
                  )
                })}
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="mb-8">
            <p className="text-sm font-semibold text-gray-700 mb-4">
              {t('video:instructionsTitle')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Volume2 className="w-4 h-4 text-blue-600" />
                </div>
                <span>{t('video:instructionQuiet')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Eye className="w-4 h-4 text-blue-600" />
                </div>
                <span>{t('video:instructionEyeLevel')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <Sun className="w-4 h-4 text-blue-600" />
                </div>
                <span>{t('video:instructionCalm')}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => setShowRecordModal(true)}
              className="flex items-center justify-center gap-3 px-6 py-4 border-2 border-blue-200 rounded-xl font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              <Camera className="w-5 h-5" />
              {t('video:openCamera')}
            </button>
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center justify-center gap-3 px-6 py-4 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Upload className="w-5 h-5" />
              {t('video:uploadVideo')}
            </button>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex items-center justify-end">
          <button
            onClick={handleSubmit}
            disabled={!allSlotsReady || !productId}
            className={`flex items-center gap-3 px-8 py-3.5 rounded-lg font-semibold text-lg transition-all ${
              allSlotsReady && productId
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
            {t('video:getReport')}
          </button>
        </div>

        {loadingMedia && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        )}
      </main>

      {/* ── Modals ─────────────────────────────────────────── */}
      <RecordVideoModal
        isOpen={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        onCancel={() => setShowRecordModal(false)}
        slotNumber={currentSlot.slot_number}
        slotLabel={totalSlots > 1 ? currentSlot.label : undefined}
        onRecordingComplete={handleRecordingComplete}
      />
      <UploadVideoModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        slotNumber={currentSlot.slot_number}
        slotLabel={totalSlots > 1 ? currentSlot.label : undefined}
        onUploadComplete={handleUploadComplete}
      />

    </PageLayout>
  )
}

/* ─── Sub-components ────────────────────────────────────────────── */

interface VideoCardProps {
  media: MediaAsset
  isSelected: boolean
  onSelect: () => void
  formatDate: (d: string) => string
}

function VideoCard({ media, isSelected, onSelect, formatDate }: VideoCardProps) {
  const { t } = useTranslation(['video'])
  return (
    <button
      onClick={onSelect}
      className={`relative group text-end rounded-xl overflow-hidden border-2 transition-all ${
        isSelected
          ? 'border-green-500 ring-2 ring-green-200'
          : 'border-gray-200 hover:border-blue-300'
      }`}
    >
      <div className="aspect-video relative overflow-hidden">
        <VideoThumbnail mediaId={media.id} />
        <div className="absolute inset-0 flex items-center justify-center">
          {isSelected ? (
            <CheckCircle className="w-8 h-8 text-green-500 drop-shadow-lg" />
          ) : (
            <Play className="w-8 h-8 text-white/80 drop-shadow-lg group-hover:text-white transition-colors" />
          )}
        </div>
      </div>

      {isSelected && (
        <div className="absolute top-1.5 start-1.5 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
          {t('video:selected')}
        </div>
      )}

      <div className="p-2">
        <p className="text-xs text-gray-500 truncate">{t('video:uploadedOn')} {formatDate(media.created_at)}</p>
      </div>
    </button>
  )
}

export default VideoFlowPage
