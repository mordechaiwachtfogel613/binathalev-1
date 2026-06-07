import { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { initiateUpload, uploadToS3, completeUpload } from '@/api/media'
import CameraGridOverlay from '@/components/CameraGridOverlay'
import { X, Play, CheckCircle2 } from 'lucide-react'

type RecordStep = 'camera_preview' | 'recording' | 'recording_preview' | 'uploading'

interface RecordVideoModalProps {
  isOpen: boolean
  onClose: () => void
  onCancel?: () => void
  slotNumber: number
  slotLabel?: string
  onRecordingComplete: (mediaId: string) => void
}

function pickRandom(arr: string[], n: number): string[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, n)
}

export default function RecordVideoModal({
  isOpen,
  onClose,
  onCancel,
  slotNumber: _slotNumber,
  slotLabel,
  onRecordingComplete,
}: RecordVideoModalProps) {
  const { t, i18n } = useTranslation(['video', 'common'])
  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  const [step, setStep] = useState<RecordStep>('camera_preview')
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [recordedMimeType, setRecordedMimeType] = useState('video/webm')
  const [isStreamReady, setIsStreamReady] = useState(false)
  const [questions, setQuestions] = useState<string[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [consentGiven, setConsentGiven] = useState(false)

  // ── Camera helpers ──────────────────────────────────────────────
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      setIsStreamReady(false)
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const startCamera = useCallback(async () => {
    try {
      setError(null)
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true,
      })
      streamRef.current = mediaStream
      setIsStreamReady(true)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        videoRef.current.play()
      }
    } catch {
      setIsStreamReady(false)
      setError(t('video:record.cameraError'))
    }
  }, [])

  // Auto‑start camera when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('camera_preview')
      setRecordedBlob(null)
      setRecordingTime(0)
      setUploadProgress(0)
      setError(null)
      setCurrentQuestionIndex(0)
      setConsentGiven(false)
      const allQuestions = t('video:questions', { returnObjects: true }) as string[]
      setQuestions(pickRandom(allQuestions, 5))
      startCamera()
    } else {
      stopCamera()
    }
    return () => stopCamera()
  }, [isOpen, startCamera, stopCamera])

  // Recording timer
  useEffect(() => {
    let interval: number | undefined
    if (step === 'recording') {
      interval = window.setInterval(() => setRecordingTime((t) => t + 1), 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [step])

  // ── Recording controls ──────────────────────────────────────────
  const startRecording = () => {
    const stream = streamRef.current
    if (!stream) return
    setRecordingTime(0)
    chunksRef.current = []

    let options: MediaRecorderOptions = {}
    let mime = 'video/webm'
    for (const candidate of [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=h264,opus',
      'video/webm',
      'video/mp4',
    ]) {
      if (MediaRecorder.isTypeSupported(candidate)) {
        options = { mimeType: candidate }
        mime = candidate.split(';')[0]
        break
      }
    }
    setRecordedMimeType(mime)

    const recorder = new MediaRecorder(stream, options)
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime })
      setRecordedBlob(blob)
      setStep('recording_preview')
      if (videoRef.current) {
        videoRef.current.srcObject = null
        videoRef.current.src = URL.createObjectURL(blob)
        videoRef.current.controls = false
      }
      stopCamera()
    }
    recorder.onerror = () => {
      setError(t('video:record.recordingError'))
      setStep('camera_preview')
    }
    mediaRecorderRef.current = recorder
    recorder.start()
    setStep('recording')
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && step === 'recording') {
      mediaRecorderRef.current.stop()
    }
  }

  const retryRecording = () => {
    setRecordedBlob(null)
    setRecordingTime(0)
    if (videoRef.current) {
      videoRef.current.controls = false
      videoRef.current.src = ''
    }
    setStep('camera_preview')
    startCamera()
  }

  // ── Upload mutation ─────────────────────────────────────────────
  const uploadMutation = useMutation({
    mutationFn: async (blob: Blob) => {
      const ext = recordedMimeType === 'video/mp4' ? 'mp4' : 'webm'
      const contentType = recordedMimeType === 'video/mp4' ? 'video/mp4' : 'video/webm'
      const fileName = `recording_${Date.now()}.${ext}`

      const init = await initiateUpload({ filename: fileName, file_size_bytes: blob.size, content_type: contentType })
      const file = new File([blob], fileName, { type: contentType })
      await uploadToS3(init.upload_url, init.upload_fields, file, (p: number) => setUploadProgress(p))
      return await completeUpload(init.upload_id)
    },
    onSuccess: (data) => {
      onRecordingComplete(data.id)
      handleClose()
    },
    onError: (err: Error) => {
      setError(t('video:record.uploadError') + ' ' + err.message)
      setStep('recording_preview')
    },
  })

  const handleUpload = () => {
    if (!recordedBlob) return
    setStep('uploading')
    uploadMutation.mutate(recordedBlob)
  }

  // Close & cleanup
  const handleClose = () => {
    stopCamera()
    if (mediaRecorderRef.current && step === 'recording') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
    onClose()
  }

  const handleCancel = () => {
    stopCamera()
    if (mediaRecorderRef.current && step === 'recording') {
      try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
    }
    if (onCancel) onCancel()
    else onClose()
  }

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" dir={i18n.language === 'he' ? 'rtl' : 'ltr'}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal card */}
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl w-[92vw] max-w-2xl max-h-[95vh] overflow-hidden flex flex-col animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-black text-gray-900">
              {step === 'recording_preview' ? t('video:record.addVideo') : t('video:record.title')}
            </h2>
            {slotLabel && <p className="text-xs text-gray-500">{slotLabel}</p>}
          </div>
          <button onClick={handleClose} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col p-4">
          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3 text-sm text-red-700">
              <span className="font-semibold">{t('video:record.error')} </span>{error}
            </div>
          )}

          {/* Instructions — camera_preview only */}
          {step === 'camera_preview' && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-700 mb-2">{t('video:record.instructions')}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1">
                {[t('video:record.tip1'), t('video:record.tip2'), t('video:record.tip3')].map((tip) => (
                  <li key={tip} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Camera Preview label */}
          {step === 'camera_preview' && (
            <p className="text-xs font-semibold text-gray-700 mb-1.5">{t('video:record.cameraView')}</p>
          )}

          {/* Recording preview card header */}
          {step === 'recording_preview' && (
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-semibold text-gray-700">{t('video:record.recordingEnded')}</p>
              <span className="text-xs font-mono text-gray-500">{formatTime(recordingTime)}</span>
            </div>
          )}

          {/* Video area */}
          <div className={`relative bg-gray-900 rounded-xl overflow-hidden flex-1 min-h-0 max-h-[45vh] ${
            step === 'recording_preview' ? 'mb-2 border-2 border-dashed border-gray-300' : 'mb-3'
          }`}>
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted={step !== 'recording_preview'}
            />

            {/* Grid overlay — camera_preview only */}
            {step === 'camera_preview' && <CameraGridOverlay />}

            {/* Recording badge */}
            {step === 'recording' && (
              <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-600/90 text-white px-4 py-2 rounded-full shadow-lg">
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
                <span className="font-mono font-bold">{formatTime(recordingTime)}</span>
                <span className="text-xs opacity-80">REC</span>
              </div>
            )}

            {/* Centered play button — preview */}
            {step === 'recording_preview' && (
              <button
                onClick={() => {
                  if (videoRef.current) {
                    if (videoRef.current.paused) videoRef.current.play()
                    else videoRef.current.pause()
                  }
                }}
                className="absolute inset-0 flex items-center justify-center group"
              >
                <div className="w-20 h-20 bg-white/90 rounded-full flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                  <Play className="w-9 h-9 text-blue-600 mr-[-3px]" />
                </div>
              </button>
            )}

            {/* Upload progress overlay */}
            {step === 'uploading' && (
              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-4 text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-white/30 border-t-white" />
                <p className="font-bold text-lg">{t('video:record.uploadingVideo')}</p>
                <div className="w-48 bg-white/20 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <span className="text-sm">{uploadProgress}%</span>
              </div>
            )}
          </div>

          {/* Recording preview hint text */}
          {step === 'recording_preview' && (
            <p className="text-xs text-gray-500 mb-2">
              {t('video:record.retakeHint')}
            </p>
          )}

          {/* Questions panel — recording only */}
          {step === 'recording' && questions.length > 0 && (
            <div className="mb-2">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-gray-500 font-medium">{t('video:record.answerQuestions')}</p>
                <p className="text-xs text-gray-400">{currentQuestionIndex + 1} / {questions.length}</p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1 mb-2">
                <div
                  className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                  style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-gray-800">
                  <span className="text-gray-400 ml-1">{t('video:questionPrefix', { num: currentQuestionIndex + 1 })}</span>
                  {questions[currentQuestionIndex]}
                </p>
                {currentQuestionIndex < questions.length - 1 && (
                  <button
                    onClick={() => setCurrentQuestionIndex((i) => i + 1)}
                    className="shrink-0 px-3 py-1 bg-gray-800 text-white text-xs rounded-lg hover:bg-gray-900 transition-colors"
                  >
                    {t('common:next')}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Consent checkbox — recording only */}
          {step === 'recording' && (
            <label className="flex items-center gap-2 cursor-pointer select-none mt-1">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-blue-600 cursor-pointer"
              />
              <span className="text-xs text-gray-600">{t('video:record.consent')}</span>
            </label>
          )}
        </div>

        {/* Footer / CTA */}
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 shrink-0">
          {step === 'camera_preview' && (
            <button
              onClick={startRecording}
              disabled={!isStreamReady}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-base hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <div className="w-3.5 h-3.5 bg-white rounded-full" />
              {t('video:record.startRecording')}
            </button>
          )}

          {step === 'recording' && (
            <button
              onClick={stopRecording}
              className="w-full py-3 bg-gray-800 text-white rounded-xl font-bold text-base hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
            >
              <div className="w-4 h-4 bg-white rounded" />
              {formatTime(recordingTime)}&nbsp;&nbsp;{t('video:record.stopRecording')}
            </button>
          )}

          {step === 'recording_preview' && (
            <div className="flex gap-3">
              <button
                onClick={retryRecording}
                className="flex-1 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black transition-colors"
              >
                {t('video:record.retake')}
              </button>
              <button
                onClick={handleUpload}
                className="flex-1 py-3 bg-white text-gray-900 border border-gray-300 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors"
              >
                {t('video:record.sendVideo')}
              </button>
            </div>
          )}

          {step === 'camera_preview' && (
            <button
              onClick={handleCancel}
              className="w-full py-2 mt-2 text-gray-500 hover:text-gray-700 text-xs font-medium transition-colors"
            >
              {t('common:cancel')}
            </button>
          )}

          {step === 'recording' && (
            <button
              onClick={handleCancel}
              className="w-full py-2 mt-2 text-gray-500 hover:text-gray-700 text-xs font-medium transition-colors"
            >
              {t('common:cancel')}
            </button>
          )}

          {step === 'uploading' && (
            <div className="text-center text-gray-500 font-medium py-1 text-sm">
              {t('video:record.uploading')} {uploadProgress}%
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
