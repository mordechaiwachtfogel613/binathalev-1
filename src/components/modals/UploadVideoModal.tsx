import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { initiateUpload, uploadToS3, completeUpload } from '@/api/media'
import { X, Upload, Film, CheckCircle, XCircle } from 'lucide-react'

type UploadStep = 'select_file' | 'uploading' | 'success'

const MAX_FILE_SIZE_MB = 100
const ALLOWED_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm']

interface UploadVideoModalProps {
  isOpen: boolean
  onClose: () => void
  slotNumber: number
  slotLabel?: string
  onUploadComplete: (mediaId: string) => void
}

export default function UploadVideoModal({
  isOpen,
  onClose,
  slotNumber: _slotNumber,
  slotLabel,
  onUploadComplete,
}: UploadVideoModalProps) {
  const { t, i18n } = useTranslation(['video', 'common'])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<UploadStep>('select_file')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // ── Upload mutation ─────────────────────────────────────────────
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      setUploadProgress(0)
      const init = await initiateUpload({
        filename: file.name,
        content_type: file.type,
        file_size_bytes: file.size,
      })
      await uploadToS3(init.upload_url, init.upload_fields, file, (p) => setUploadProgress(p))
      return await completeUpload(init.upload_id)
    },
    onSuccess: (data) => {
      setStep('success')
      setTimeout(() => {
        onUploadComplete(data.id)
        handleClose()
      }, 200)
    },
    onError: (err: Error) => {
      setError(t('video:upload.uploadError') + ' ' + err.message)
      setStep('select_file')
    },
  })

  // ── File selection ──────────────────────────────────────────────
  const validateAndSet = (file: File) => {
    setError(null)
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(t('video:upload.unsupportedType'))
      return
    }
    if (file.size / (1024 * 1024) > MAX_FILE_SIZE_MB) {
      setError(t('video:upload.fileTooLarge') + ` (${MAX_FILE_SIZE_MB}MB)`)
      return
    }
    setSelectedFile(file)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) validateAndSet(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) validateAndSet(file)
  }

  const handleUpload = () => {
    if (!selectedFile) return
    setStep('uploading')
    uploadMutation.mutate(selectedFile)
  }

  const handleClear = () => {
    setSelectedFile(null)
    setError(null)
    setUploadProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClose = () => {
    setStep('select_file')
    setSelectedFile(null)
    setError(null)
    setUploadProgress(0)
    onClose()
  }

  const formatSize = (b: number) => {
    const mb = b / (1024 * 1024)
    return mb < 1 ? `${(b / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir={i18n.language === 'he' ? 'rtl' : 'ltr'}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal card */}
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl w-[90vw] max-w-3xl max-h-[90vh] overflow-hidden flex flex-col animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-black text-gray-900">{t('video:upload.title')}</h2>
            {slotLabel && <p className="text-sm text-gray-500">{slotLabel}</p>}
          </div>
          <button onClick={handleClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {step === 'select_file' && !selectedFile && (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="border-4 border-dashed border-gray-200 rounded-2xl p-16 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_TYPES.join(',')}
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-50 rounded-full mb-5 group-hover:scale-110 transition-transform">
                <Upload className="w-10 h-10 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{t('video:upload.dragHere')}</h3>
              <p className="text-gray-500 mb-4">{t('video:upload.orClickToSelect')}</p>
              <span className="inline-flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-full text-sm text-gray-500">
                <Film className="w-4 h-4" />
                MP4, MOV, AVI, WebM — {t('video:upload.maxSize', { size: MAX_FILE_SIZE_MB })}
              </span>
            </div>
          )}

          {step === 'select_file' && selectedFile && (
            <div className="border-2 border-blue-200 rounded-2xl p-6 bg-blue-50/30">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Film className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 truncate">{selectedFile.name}</p>
                  <p className="text-sm text-gray-500">{formatSize(selectedFile.size)}</p>
                </div>
                <button
                  onClick={handleClear}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {step === 'uploading' && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-50 rounded-full mb-4 animate-pulse">
                <Upload className="w-8 h-8 text-blue-600" />
              </div>
              <p className="text-lg font-bold text-gray-800 mb-2">{t('video:upload.uploading')}</p>
              <p className="text-sm text-gray-500 mb-6">{t('video:upload.justAMoment')}</p>
              <div className="max-w-sm mx-auto">
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden mb-2">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-blue-600">{uploadProgress}%</span>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-xl font-bold text-green-800">{t('video:upload.uploadSuccess')}</p>
            </div>
          )}
        </div>

        {/* Footer / CTA */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
          {step === 'select_file' && (
            <div className="flex flex-col gap-2">
              <button
                onClick={handleUpload}
                disabled={!selectedFile}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {t('video:upload.title')}
              </button>
              <button
                onClick={handleClose}
                className="w-full py-3 text-gray-500 hover:text-gray-700 text-sm font-medium transition-colors"
              >
                {t('common:cancel')}
              </button>
            </div>
          )}

          {step === 'uploading' && (
            <div className="text-center text-gray-500 font-medium py-2">
              {t('video:record.uploading')} {uploadProgress}%
            </div>
          )}

          {step === 'success' && (
            <div className="text-center text-green-600 font-medium py-2">
              {t('video:upload.videoReady')}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
