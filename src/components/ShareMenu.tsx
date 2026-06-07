import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/contexts/ToastContext'
import { 
  Share2, 
  Link as LinkIcon, 
  Mail, 
  MessageCircle, 
  Facebook,
  Linkedin,
  Twitter,
  QrCode,
  Copy,
  Check,
  X,
  FileText,
  Send,
  Instagram
} from 'lucide-react'

interface ShareMenuProps {
  diagnosisId: string
  shareUrl?: string
  title: string
  onClose: () => void
}

export default function ShareMenu({ diagnosisId, shareUrl, title, onClose }: ShareMenuProps) {
  const [copied, setCopied] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const { t, i18n } = useTranslation(['share', 'common'])
  const toast = useToast()
  
  const fullShareUrl = shareUrl || `${window.location.origin}/diagnosis/${diagnosisId}/result`
  const shareText = t('share:menu.emailSubject', { title })

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(fullShareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard API unavailable — fail silently
    }
  }

  const shareToWhatsApp = () => {
    const text = encodeURIComponent(`${shareText}\n\n${fullShareUrl}`)
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }

  const shareToTelegram = () => {
    const text = encodeURIComponent(shareText)
    const url = encodeURIComponent(fullShareUrl)
    window.open(`https://t.me/share/url?url=${url}&text=${text}`, '_blank')
  }

  const shareToFacebook = () => {
    const url = encodeURIComponent(fullShareUrl)
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank')
  }

  const shareToLinkedIn = () => {
    const url = encodeURIComponent(fullShareUrl)
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}`, '_blank')
  }

  const shareToTwitter = () => {
    const text = encodeURIComponent(shareText)
    const url = encodeURIComponent(fullShareUrl)
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank')
  }

  const shareViaEmail = () => {
    const subject = encodeURIComponent(shareText)
    const body = encodeURIComponent(t('share:menu.emailBody', { url: fullShareUrl }))
    window.location.href = `mailto:?subject=${subject}&body=${body}`
  }

  const shareViaSMS = () => {
    const text = encodeURIComponent(`${shareText}\n\n${fullShareUrl}`)
    // iOS and Android support
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    if (isMobile) {
      window.location.href = `sms:?&body=${text}`
    } else {
      // Fallback for desktop - just copy the message
      navigator.clipboard.writeText(`${shareText}\n\n${fullShareUrl}`)
      toast.success(t('share:menu.smsCopied'))
    }
  }

  const generateQRCode = () => {
    setShowQR(true)
  }

  const downloadAsText = () => {
    const content = `${shareText}\n\n${t('share:menu.textFileLink')} ${fullShareUrl}\n\n${t('share:menu.textFileCreatedDate')} ${new Date().toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US')}`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `diagnosis-${diagnosisId}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const shareToMessenger = () => {
    const url = encodeURIComponent(fullShareUrl)
    window.open(`fb-messenger://share/?link=${url}`, '_blank')
    // Fallback for desktop
    setTimeout(() => {
      window.open(`https://www.facebook.com/dialog/send?link=${url}&app_id=YOUR_APP_ID&redirect_uri=${url}`, '_blank')
    }, 500)
  }

  const shareToViber = () => {
    const text = encodeURIComponent(shareText)
    const url = encodeURIComponent(fullShareUrl)
    window.open(`viber://forward?text=${text} ${url}`, '_blank')
  }

  const shareToInstagram = () => {
    // Instagram doesn't support direct link sharing via URL scheme
    // So we copy the link and guide the user
    navigator.clipboard.writeText(fullShareUrl)
    toast.success(t('share:menu.instagramCopied'))
  }

  // Use Web Share API if available
  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareText,
          text: t('share:menu.nativeShareText'),
          url: fullShareUrl,
        })
      } catch (error) {
        console.log('Share cancelled or failed:', error)
      }
    }
  }

  const shareOptions = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'from-gray-600 to-gray-700',
      hoverColor: 'hover:shadow-gray-300',
      action: shareToWhatsApp,
    },
    {
      name: 'Telegram',
      icon: Send,
      color: 'from-blue-400 to-blue-500',
      hoverColor: 'hover:shadow-blue-300',
      action: shareToTelegram,
    },
    {
      name: 'Facebook',
      icon: Facebook,
      color: 'from-blue-600 to-blue-700',
      hoverColor: 'hover:shadow-blue-400',
      action: shareToFacebook,
    },
    {
      name: 'Messenger',
      icon: MessageCircle,
      color: 'from-blue-500 to-purple-500',
      hoverColor: 'hover:shadow-blue-300',
      action: shareToMessenger,
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      color: 'from-blue-700 to-blue-800',
      hoverColor: 'hover:shadow-blue-400',
      action: shareToLinkedIn,
    },
    {
      name: 'Twitter',
      icon: Twitter,
      color: 'from-sky-400 to-sky-500',
      hoverColor: 'hover:shadow-sky-300',
      action: shareToTwitter,
    },
    {
      name: 'Email',
      icon: Mail,
      color: 'from-purple-500 to-purple-600',
      hoverColor: 'hover:shadow-purple-300',
      action: shareViaEmail,
    },
    {
      name: 'SMS',
      icon: MessageCircle,
      color: 'from-pink-500 to-pink-600',
      hoverColor: 'hover:shadow-pink-300',
      action: shareViaSMS,
    },
    {
      name: 'Viber',
      icon: MessageCircle,
      color: 'from-purple-600 to-purple-700',
      hoverColor: 'hover:shadow-purple-300',
      action: shareToViber,
    },
    {
      name: 'Instagram',
      icon: Instagram,
      color: 'from-gray-700 via-gray-800 to-gray-900',
      hoverColor: 'hover:shadow-gray-400',
      action: shareToInstagram,
    },
    {
      name: 'QR Code',
      icon: QrCode,
      color: 'from-gray-700 to-gray-800',
      hoverColor: 'hover:shadow-gray-400',
      action: generateQRCode,
    },
  ]

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" dir={i18n.dir()} onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <Share2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-gray-900">{t('share:menu.title')}</h2>
              <p className="text-sm text-gray-600">{t('share:menu.subtitle')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Native Share (Mobile) */}
        {typeof navigator !== 'undefined' && 'share' in navigator && (
          <div className="p-6 border-b">
            <button
              onClick={handleNativeShare}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3"
            >
              <Share2 className="w-5 h-5" />
              {t('share:menu.quickShare')}
            </button>
          </div>
        )}

        {/* Copy Link Section */}
        <div className="p-6 border-b bg-gradient-to-br from-blue-50 to-purple-50">
          <div className="flex items-center gap-2 mb-3">
            <LinkIcon className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-bold text-gray-900">{t('share:menu.copyLink')}</h3>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={fullShareUrl}
              readOnly
              className="flex-1 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl font-mono text-sm text-gray-600 focus:outline-none focus:border-purple-400"
            />
            <button
              onClick={handleCopyLink}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5" />
                  {t('share:menu.copied')}
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  {t('share:menu.copy')}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Share Platforms */}
        <div className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">{t('share:menu.socialShare')}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {shareOptions.map((option) => {
              const Icon = option.icon
              return (
                <button
                  key={option.name}
                  onClick={option.action}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl bg-gradient-to-br ${option.color} text-white hover:shadow-xl ${option.hoverColor} hover:scale-105 transition-all duration-300`}
                >
                  <Icon className="w-8 h-8" />
                  <span className="text-sm font-bold">{option.name}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Additional Actions */}
        <div className="p-6 border-t">
          <h3 className="text-lg font-bold text-gray-900 mb-4">{t('share:menu.moreActions')}</h3>
          <div className="flex gap-3">
            <button
              onClick={downloadAsText}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-bold hover:border-purple-400 hover:bg-purple-50 transition-all duration-300"
            >
              <FileText className="w-5 h-5" />
              {t('share:menu.saveAsText')}
            </button>
          </div>
        </div>

        {/* QR Code Modal */}
        {showQR && (
          <div className="absolute inset-0 bg-white rounded-3xl flex flex-col items-center justify-center p-8">
            <button
              onClick={() => setShowQR(false)}
              className="absolute top-4 left-4 text-gray-400 hover:text-gray-600 hover:bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
            <div className="text-center mb-6">
              <h3 className="text-2xl font-black text-gray-900 mb-2">{t('share:menu.scanCode')}</h3>
              <p className="text-gray-600">{t('share:menu.scanCodeDesc')}</p>
            </div>
            <div className="p-6 bg-white border-4 border-gray-200 rounded-2xl">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(fullShareUrl)}`}
                alt="QR Code"
                className="w-64 h-64"
              />
            </div>
            <p className="text-sm text-gray-500 mt-4 text-center max-w-sm">
              {t('share:menu.scanWithCamera')}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
