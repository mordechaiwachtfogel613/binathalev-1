import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listMyDiagnosis, deleteDiagnosis } from '@/api/diagnosis'
import { createShare, listDiagnosisShares, buildShareUrl } from '@/api/shares'
import { getMyOrders } from '@/api/orders'
import { listMyMedia, getMediaPreviewUrl } from '@/api/media'
import { getProducts } from '@/api/products'
import { useConsentRequired } from '@/hooks/useConsentRequired'
import { Container, Button, PageLayout } from '@/components/ui'
import ConsentModal from '@/components/ConsentModal'
import ShareMenu from '@/components/ShareMenu'
import {  Play, Camera, Upload, FileVideo, X, Search, MoreVertical, Share2, Trash2 } from 'lucide-react'
import VideoThumbnail from '@/components/VideoThumbnail'

// Check if mock mode is enabled
const MOCK_MODE = import.meta.env.VITE_MOCK_VIDEO_UPLOAD === 'true'

type DashboardTab = 'diagnoses' | 'videos'

interface UnifiedDiagnosisItem {
  id: string
  productId: string
  productTitle: string
  status: string
  createdAt: string
  completedAt: string | null
  type: 'diagnosis' | 'pending'
}

function UserDashboardPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation(['dashboard', 'common'])
  const [searchParams, setSearchParams] = useSearchParams()
  const { showConsentModal, handleConsented } = useConsentRequired()
  const [shareMenuDiagnosisId, setShareMenuDiagnosisId] = useState<string | null>(null)
  const [shareMenuTitle, setShareMenuTitle] = useState<string>('')
  const [shareMenuUrl, setShareMenuUrl] = useState<string | undefined>(undefined)
  const [creatingShareId, setCreatingShareId] = useState<string | null>(null)
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)

  const activeTab: DashboardTab = (searchParams.get('tab') as DashboardTab) || 'diagnoses'
  const setActiveTab = (tab: DashboardTab) => {
    setSearchParams({ tab })
    setSearchQuery('')
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null)
      }
    }
    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [openMenuId])

  const { data: diagnoses, isLoading: loadingDiagnoses, isError: diagnosesError } = useQuery({
    queryKey: ['my-diagnoses'],
    queryFn: listMyDiagnosis,
  })

  const { data: orders, isLoading: loadingOrders, isError: ordersError } = useQuery({
    queryKey: ['my-orders'],
    queryFn: getMyOrders,
  })

  const { data: myMedia, isLoading: loadingMedia } = useQuery({
    queryKey: ['my-media'],
    queryFn: listMyMedia,
  })

  const { data: mockProducts, isLoading: loadingMockProducts } = useQuery({
    queryKey: ['mock-products', i18n.language],
    queryFn: () => getProducts(),
    enabled: MOCK_MODE,
  })

  // Lightweight catalog fetch so we can detect book products and route
  // their dashboard cards to the dedicated book status page.
  const { data: allProducts } = useQuery({
    queryKey: ['products', i18n.language],
    queryFn: () => getProducts(),
  })

  const bookProductIds = useMemo(() => {
    const set = new Set<string>()
    for (const p of allProducts ?? []) {
      if (p.result_layout === 'book' || p.requires_shipping) {
        set.add(p.id.toLowerCase())
      }
    }
    return set
  }, [allProducts])

  // Filter to only completed video uploads (exclude non-video files)
  const savedVideos = (myMedia ?? []).filter(
    (m) => m.status === 'completed' && m.content_type?.startsWith('video/')
  )

  const handlePlayPreview = async (mediaId: string) => {
    setPreviewVideoId(mediaId)
    setLoadingPreview(true)
    try {
      const data = await getMediaPreviewUrl(mediaId)
      setPreviewUrl(data.preview_url)
    } catch {
      setPreviewUrl(null)
    } finally {
      setLoadingPreview(false)
    }
  }

  const closePreview = () => {
    setPreviewVideoId(null)
    setPreviewUrl(null)
  }

  const handleOpenShare = async (diagnosisId: string, title: string) => {
    setOpenMenuId(null)
    setCreatingShareId(diagnosisId)
    try {
      const existing = await listDiagnosisShares(diagnosisId)
      const active = existing.find(s => !s.revoked_at && (!s.expires_at || new Date(s.expires_at) > new Date()))
      const url = active ? buildShareUrl(active.share_token) : (await createShare({ diagnosis_run_id: diagnosisId, permissions: 'view_only' })).share_url
      setShareMenuUrl(url)
      setShareMenuDiagnosisId(diagnosisId)
      setShareMenuTitle(title)
    } catch (err) {
      console.error(err)
      alert('הפעולה נכשלה. אנא נסה שוב.')
    } finally {
      setCreatingShareId(null)
    }
  }

  const handleDelete = async (diagnosisId: string) => {
    setOpenMenuId(null)
    try {
      await deleteDiagnosis(diagnosisId)
      // Remove locally instead of re-fetching entire list
      queryClient.setQueryData(['my-diagnoses'], (old: unknown) =>
        Array.isArray(old) ? old.filter((d: { id: string }) => d.id !== diagnosisId) : old
      )
    } catch (err) {
      console.error(err)
      alert('הפעולה נכשלה. אנא נסה שוב.')
    }
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return ''
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getSourceLabel = (source: string | null) => {
    if (source === 'camera_capture') return t('dashboard:videos.sourceCamera')
    return t('dashboard:videos.sourceUpload')
  }

  const getSourceIcon = (source: string | null) => {
    if (source === 'camera_capture') return <Camera className="w-3.5 h-3.5" />
    return <Upload className="w-3.5 h-3.5" />
  }

  // Normalize UUID to lowercase for consistent comparison
  const normalizeId = (id: string | null | undefined): string => 
    (id ?? '').toLowerCase().trim()

  // Create unified list of diagnoses combining:
  // 1. All existing DiagnosisRuns (with their actual status)
  // 2. Pending entitlements (paid order items that don't yet have a DiagnosisRun)
  const unifiedDiagnoses = useMemo((): UnifiedDiagnosisItem[] => {
    if (!orders || !diagnoses) return []

    const items: UnifiedDiagnosisItem[] = diagnoses.map(d => ({
      id: d.id,
      productId: d.product_id,
      productTitle: d.product_title,
      status: d.status,
      createdAt: d.created_at,
      completedAt: d.completed_at,
      type: 'diagnosis' as const,
    }))

    // Count diagnoses per product (normalized UUID for comparison)
    const diagnosisCountByProduct = new Map<string, number>()
    for (const d of diagnoses) {
      const normalizedPid = normalizeId(d.product_id)
      if (normalizedPid) {
        diagnosisCountByProduct.set(
          normalizedPid,
          (diagnosisCountByProduct.get(normalizedPid) || 0) + 1
        )
      }
    }

    // Group order items by product (normalized UUID for comparison)
    const orderItemsByProduct = new Map<string, Array<{ orderId: string; orderDate: string; productTitle: string; originalProductId: string }>>()
    for (const order of orders.filter(o => o.status === 'paid')) {
      for (const item of order.items) {
        const qty = item.qty || 1
        const normalizedPid = normalizeId(item.product_id)
        if (!normalizedPid) continue
        const list = orderItemsByProduct.get(normalizedPid) || []
        for (let i = 0; i < qty; i++) {
          list.push({ orderId: order.id, orderDate: order.created_at, productTitle: item.product_title, originalProductId: item.product_id })
        }
        orderItemsByProduct.set(normalizedPid, list)
      }
    }

    // Create pending items only for unused entitlements
    for (const [normalizedProductId, orderItems] of orderItemsByProduct) {
      const usedCount = diagnosisCountByProduct.get(normalizedProductId) || 0
      for (let i = usedCount; i < orderItems.length; i++) {
        const oi = orderItems[i]
        items.push({
          id: oi.orderId,
          productId: oi.originalProductId,
          productTitle: oi.productTitle,
          status: 'awaiting_upload',
          createdAt: oi.orderDate,
          completedAt: null,
          type: 'pending' as const,
        })
      }
    }

    return items.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [orders, diagnoses])

  // Filter by search query
  const filteredDiagnoses = useMemo(() => {
    if (!searchQuery.trim()) return unifiedDiagnoses
    const q = searchQuery.toLowerCase()
    return unifiedDiagnoses.filter(item => item.productTitle.toLowerCase().includes(q))
  }, [unifiedDiagnoses, searchQuery])

  const pendingItems = filteredDiagnoses.filter(
    item => item.status !== 'completed'
  )
  const completeItems = filteredDiagnoses.filter(
    item => item.status === 'completed'
  )

  const getStatusBadgeText = (status: string) => {
    switch (status) {
      case 'failed': return t('dashboard:statusBadge.failed')
      case 'processing': return t('dashboard:statusBadge.processing')
      case 'queued': return t('dashboard:statusBadge.queued')
      case 'created': return t('dashboard:statusBadge.created')
      case 'awaiting_upload': return t('dashboard:statusBadge.awaitingUpload')
      default: return status
    }
  }

  const handleMockDiagnosis = () => {
    const mockMediaId = crypto.randomUUID()
    const fallbackProductId = mockProducts?.[0]?.id
    if (!fallbackProductId) {
      navigate('/products')
      return
    }
    navigate(`/video?product_id=${fallbackProductId}&mock_media_id=${mockMediaId}`)
  }

  if (diagnosesError || ordersError) {
    return (
      <div className="text-center p-8 text-red-600">
        אירעה שגיאה בטעינת הנתונים. אנא רענן את הדף.
      </div>
    )
  }

  return (
    <PageLayout>

      {showConsentModal && <ConsentModal onConsented={handleConsented} />}

      <main className="py-8">
        <Container className="max-w-5xl">
          {/* Page Title */}
          <h1 className="text-3xl font-black text-gray-900 mb-6">{t('dashboard:title')}</h1>

          {/* Mock Mode */}
          {MOCK_MODE && (
            <div className="mb-6 bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
              <div className="flex items-center gap-4">
                <div className="text-3xl">🧪</div>
                <div className="flex-1">
                  <h3 className="font-bold text-purple-900 mb-0.5">{t('dashboard:mockMode.title')}</h3>
                  <p className="text-sm text-purple-700">{t('dashboard:mockMode.desc')}</p>
                </div>
                <Button
                  onClick={handleMockDiagnosis}
                  variant="primary"
                  className="bg-purple-600 hover:bg-purple-700"
                  disabled={loadingMockProducts || !mockProducts?.length}
                >
                  {t('dashboard:mockMode.createMock')}
                </Button>
              </div>
            </div>
          )}

          {/* Tabs + Search row */}
          <div className="flex items-center justify-between mb-6">
            {/* Tabs */}
            <div className="flex gap-0">
              <button
                onClick={() => setActiveTab('diagnoses')}
                className={`px-5 py-2 font-semibold text-base transition-all border ${
                  activeTab === 'diagnoses'
                    ? 'border-gray-800 text-gray-900 bg-white rounded-e-md'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {t('dashboard:tabs.diagnoses')}
              </button>
              <button
                onClick={() => setActiveTab('videos')}
                className={`px-5 py-2 font-semibold text-base transition-all border ${
                  activeTab === 'videos'
                    ? 'border-gray-800 text-gray-900 bg-white rounded-s-md'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {t('dashboard:tabs.videos')}
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder={activeTab === 'diagnoses' ? t('dashboard:search') : t('dashboard:videos.search')}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pe-4 ps-10 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-200 w-56"
              />
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>
          </div>

          {/* Diagnoses Tab */}
          {activeTab === 'diagnoses' && (
            <div>
              {loadingDiagnoses || loadingOrders ? (
                <div className="text-center py-16">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : filteredDiagnoses.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-gray-500 font-medium mb-4">{t('dashboard:noDiagnoses')}</p>
                  <Link to="/products">
                    <Button variant="primary">{t('dashboard:startFirst')}</Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Pending section */}
                  {pendingItems.length > 0 && (
                    <div className="mb-8">
                      <h2 className="text-base font-bold text-gray-900 mb-4">
                        {t('dashboard:pendingReports', { count: pendingItems.length })}
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {pendingItems.map(item => (
                          <div
                            key={`${item.type}-${item.id}`}
                            className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <h3 className="font-bold text-gray-900 text-base leading-tight">
                                {item.productTitle}
                              </h3>
                              <span className="me-3 shrink-0 inline-block px-3 py-0.5 border border-gray-300 rounded-full text-xs font-medium text-gray-600 bg-white">
                                {getStatusBadgeText(item.status)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 mb-4">
                              {t('dashboard:requestDate')} {formatDate(item.createdAt)}
                            </p>
                            {item.status === 'awaiting_upload' ? (
                              <button
                                onClick={() => navigate(`/video?product_id=${item.productId}&order_id=${item.id}`)}
                                className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
                              >
                                {t('dashboard:startDiagnosis')}
                              </button>
                            ) : (
                              <Link
                                to={
                                  bookProductIds.has((item.productId || '').toLowerCase())
                                    ? `/diagnosis/${item.id}/book-status`
                                    : `/diagnosis/${item.id}/waiting`
                                }
                                className="inline-block px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
                              >
                                {t('dashboard:viewStatus')}
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Complete section */}
                  {completeItems.length > 0 && (
                    <div>
                      <h2 className="text-base font-bold text-gray-900 mb-4">
                        {t('dashboard:completedReports', { count: completeItems.length })}
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {completeItems.map(item => (
                          <div
                            key={`diagnosis-${item.id}`}
                            className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm relative"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <h3 className="font-bold text-gray-900 text-base leading-tight flex-1">
                                {item.productTitle}
                              </h3>
                              <span className="me-2 shrink-0 inline-block px-3 py-0.5 border border-gray-300 rounded-full text-xs font-medium text-gray-600 bg-white">
                                {t('dashboard:statusBadge.completed')}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500">
                              {t('dashboard:requestDate')} {formatDate(item.createdAt)}
                            </p>
                            {item.completedAt && (
                              <p className="text-sm text-gray-500 mb-4">
                                {t('dashboard:completedDate')} {formatDate(item.completedAt)}
                              </p>
                            )}
                            <div className="flex items-center justify-between mt-4">
                              <Link
                                to={
                                  bookProductIds.has((item.productId || '').toLowerCase())
                                    ? `/diagnosis/${item.id}/book-status`
                                    : `/diagnosis/${item.id}/result`
                                }
                                className="inline-block px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
                              >
                                {t('dashboard:viewReport')}
                              </Link>

                              {/* Three-dot menu */}
                              <div className="relative" ref={openMenuId === item.id ? menuRef : undefined}>
                                <button
                                  onClick={() => setOpenMenuId(openMenuId === item.id ? null : item.id)}
                                  className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-500"
                                  aria-label="אפשרויות נוספות"
                                >
                                  <MoreVertical className="w-5 h-5" />
                                </button>
                                {openMenuId === item.id && (
                                  <div className="absolute start-0 bottom-8 z-20 w-36 bg-white border border-gray-200 rounded-xl shadow-lg py-1">
                                    <button
                                      onClick={() => handleOpenShare(item.id, item.productTitle)}
                                      disabled={creatingShareId === item.id}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                                    >
                                      {creatingShareId === item.id
                                        ? <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                        : <Share2 className="w-4 h-4" />
                                      }
                                      {t('dashboard:share')}
                                    </button>
                                    <button
                                      onClick={() => handleDelete(item.id)}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      {t('dashboard:delete')}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Saved Videos Tab */}
          {activeTab === 'videos' && (
            <div className="mb-12">
              {loadingMedia ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : savedVideos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedVideos.filter(m => !searchQuery.trim() || m.filename?.toLowerCase().includes(searchQuery.toLowerCase())).map((media) => (
                    <div
                      key={media.id}
                      className="group relative rounded-2xl overflow-hidden border-2 border-gray-200 hover:border-blue-300 hover:shadow-lg transition-all duration-200 bg-white"
                    >
                      <button
                        onClick={() => handlePlayPreview(media.id)}
                        className="w-full aspect-video relative cursor-pointer overflow-hidden"
                      >
                        <VideoThumbnail mediaId={media.id} />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-14 h-14 bg-white/90 group-hover:bg-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-7 h-7 text-blue-600 mr-[-2px]" />
                          </div>
                        </div>
                        <div className="absolute bottom-2 end-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                          {formatFileSize(media.file_size_bytes)}
                        </div>
                      </button>
                      <div className="p-4">
                        <p className="text-sm font-bold text-gray-900 truncate mb-1">
                          {media.filename}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1">
                            {getSourceIcon(media.source)}
                            {getSourceLabel(media.source)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(media.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <FileVideo className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium mb-4">{t('dashboard:videos.noVideos')}</p>
                  <p className="text-sm text-gray-400 mb-4">{t('dashboard:videos.noVideosDesc')}</p>
                  <Link to="/products">
                    <Button variant="primary">{t('dashboard:videos.buyNew')}</Button>
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Video Preview Modal */}
          {previewVideoId && (
            <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={closePreview}>
              <div className="bg-white rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900">{t('dashboard:videos.preview')}</h3>
                  <button onClick={closePreview} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
                <div className="aspect-video bg-black flex items-center justify-center">
                  {loadingPreview ? (
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
                  ) : previewUrl ? (
                    <video src={previewUrl} controls autoPlay className="w-full h-full object-contain" />
                  ) : (
                    <p className="text-white text-sm">{t('dashboard:videos.cannotLoad')}</p>
                  )}
                </div>
              </div>
            </div>
          )}

        </Container>
      </main>

      {shareMenuDiagnosisId && (
        <ShareMenu
          diagnosisId={shareMenuDiagnosisId}
          shareUrl={shareMenuUrl}
          title={shareMenuTitle}
          onClose={() => {
            setShareMenuDiagnosisId(null)
            setShareMenuTitle('')
            setShareMenuUrl(undefined)
          }}
        />
      )}

    </PageLayout>
  )
}

export default UserDashboardPage
