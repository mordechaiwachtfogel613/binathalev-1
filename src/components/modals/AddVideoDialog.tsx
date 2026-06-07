import { useNavigate } from 'react-router-dom'
import { useModal } from '@/contexts/ModalContext'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui'
import { X, Video, Upload } from 'lucide-react'

/**
 * Small popup dialog for choosing video input method.
 * Opened after payment success or from dashboard for pending diagnoses.
 */
export default function AddVideoDialog() {
  const { closeModal, metadata } = useModal()
  const { t } = useTranslation(['video', 'common'])
  const navigate = useNavigate()

  const currentParams = new URLSearchParams(window.location.search)
  const productId = metadata.productId ?? currentParams.get('product_id') ?? undefined
  const orderId = metadata.orderId ?? currentParams.get('order_id') ?? undefined
  const videoParams = new URLSearchParams()
  if (productId) {
    videoParams.set('product_id', productId)
  }
  if (orderId) {
    videoParams.set('order_id', orderId)
  }
  const videoPath = videoParams.size > 0 ? `/video?${videoParams.toString()}` : '/video'

  const handleCamera = () => {
    closeModal()
    navigate(videoPath)
  }

  const handleUpload = () => {
    closeModal()
    navigate(videoPath)
  }

  return (
    <div
      className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden animate-slide-up"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 pb-2">
        <h2 className="text-xl font-black text-gray-900">
          {t('video:addVideo.title')}
        </h2>
        <button
          onClick={closeModal}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <div className="p-6 pt-2 space-y-3">
        <p className="text-sm text-gray-600 mb-4">
          {t('video:addVideo.description')}
        </p>

        <button
          onClick={handleCamera}
          className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all group"
        >
          <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
            <Video className="w-6 h-6 text-blue-600" />
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-900">{t('video:addVideo.camera')}</p>
            <p className="text-xs text-gray-500">{t('video:addVideo.cameraDesc')}</p>
          </div>
        </button>

        <button
          onClick={handleUpload}
          className="w-full flex items-center gap-4 p-4 border-2 border-gray-200 rounded-xl hover:border-purple-400 hover:bg-purple-50 transition-all group"
        >
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
            <Upload className="w-6 h-6 text-purple-600" />
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-900">{t('video:addVideo.upload')}</p>
            <p className="text-xs text-gray-500">{t('video:addVideo.uploadDesc')}</p>
          </div>
        </button>

        <Button
          onClick={closeModal}
          variant="ghost"
          className="w-full mt-2"
        >
          {t('common:cancel')}
        </Button>
      </div>
    </div>
  )
}
