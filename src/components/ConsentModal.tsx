import { useState, useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getActiveDocuments, consentToAll } from '@/api/legal'
import { Shield, FileText, Lock, CheckCircle } from 'lucide-react'

interface ConsentModalProps {
  onConsented: () => void
}

export default function ConsentModal({ onConsented }: ConsentModalProps) {
  const { t, i18n } = useTranslation(['consent', 'common'])
  const [agreedToAll, setAgreedToAll] = useState(false)
  const [showDetails, setShowDetails] = useState<'terms' | 'privacy' | 'consent' | null>(null)

  const { data: documents, isLoading } = useQuery({
    queryKey: ['active-documents'],
    queryFn: getActiveDocuments,
  })

  const consentMutation = useMutation({
    mutationFn: consentToAll,
    onSuccess: () => {
      onConsented()
    },
    onError: () => {
      alert('אירעה שגיאה. אנא נסה שוב.')
    },
  })

  useEffect(() => {
    // If user already consented, close modal
    if (documents?.user_has_consented) {
      onConsented()
    }
  }, [documents, onConsented])

  const handleConsent = () => {
    if (agreedToAll) {
      consentMutation.mutate()
    }
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" dir={i18n.dir()}>
        <div className="bg-white rounded-2xl p-8 shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mx-auto"></div>
          <p className="text-center mt-4 text-gray-700 font-medium">{t('consent:loading')}</p>
        </div>
      </div>
    )
  }

  if (!documents || documents.user_has_consented) {
    return null
  }

  const currentDoc = showDetails === 'terms' 
    ? documents.terms_of_service
    : showDetails === 'privacy'
    ? documents.privacy_policy
    : showDetails === 'consent'
    ? documents.consent_form
    : null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" dir={i18n.dir()}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b bg-gradient-to-br from-purple-50 to-pink-50">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-black text-gray-900">{t('consent:title')}</h2>
          </div>
          <p className="text-sm text-gray-700 font-medium">
            {t('consent:subtitle')}
          </p>
        </div>

        {/* Content */}
        {!currentDoc ? (
          <div className="p-6 flex-1 overflow-y-auto">
            {/* Document Links */}
            <div className="space-y-4 mb-6">
              {documents.terms_of_service && (
                <button
                  onClick={() => setShowDetails('terms')}
                  className="group w-full text-end p-5 border-2 border-gray-200 rounded-2xl hover:border-purple-400 hover:bg-purple-50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                        <FileText className="w-6 h-6 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg">{t('consent:termsOfService')}</h3>
                        <p className="text-sm text-gray-600">{t('consent:termsReadTime', { version: documents.terms_of_service.version })}</p>
                      </div>
                    </div>
                    <span className="text-purple-600 font-bold group-hover:translate-x-1 transition-transform">⟵</span>
                  </div>
                </button>
              )}

              {documents.privacy_policy && (
                <button
                  onClick={() => setShowDetails('privacy')}
                  className="group w-full text-end p-5 border-2 border-gray-200 rounded-2xl hover:border-purple-400 hover:bg-purple-50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                        <Lock className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg">{t('consent:privacyPolicy')}</h3>
                        <p className="text-sm text-gray-600">{t('consent:privacyDesc', { version: documents.privacy_policy.version })}</p>
                      </div>
                    </div>
                    <span className="text-purple-600 font-bold group-hover:translate-x-1 transition-transform">⟵</span>
                  </div>
                </button>
              )}

              {documents.consent_form && (
                <button
                  onClick={() => setShowDetails('consent')}
                  className="group w-full text-end p-5 border-2 border-gray-200 rounded-2xl hover:border-purple-400 hover:bg-purple-50 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                        <CheckCircle className="w-6 h-6 text-gray-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg">{t('consent:consentForm')}</h3>
                        <p className="text-sm text-gray-600">{t('consent:consentDesc', { version: documents.consent_form.version })}</p>
                      </div>
                    </div>
                    <span className="text-purple-600 font-bold group-hover:translate-x-1 transition-transform">⟵</span>
                  </div>
                </button>
              )}
            </div>

            {/* Agreement Checkbox */}
            <div className="border-t pt-6">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={agreedToAll}
                  onChange={(e) => setAgreedToAll(e.target.checked)}
                  className="mt-1 h-6 w-6 text-purple-600 border-2 border-gray-300 rounded focus:ring-2 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-800 leading-relaxed">
                  {t('consent:agreementText')}{' '}
                  <strong className="font-bold">{t('consent:agreementBold')}</strong> {t('consent:agreementSuffix')}
                </span>
              </label>
            </div>

            {consentMutation.isError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">
                  {t('consent:consentError')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 flex-1 overflow-y-auto">
            <button
              onClick={() => setShowDetails(null)}
              className="flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-4"
            >
              {t('consent:backToList')}
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-4">{currentDoc.title}</h3>
            
            <div className="prose prose-sm max-w-none">
              <div className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {currentDoc.content}
              </div>
            </div>

            <div className="mt-6 pt-6 border-t">
              <p className="text-xs text-gray-500">
                {t('consent:versionInfo', { version: currentDoc.version, date: new Date(currentDoc.effective_date).toLocaleDateString(i18n.language === 'he' ? 'he-IL' : 'en-US') })}
              </p>
            </div>
          </div>
        )}

        {/* Footer */}
        {!currentDoc && (
          <div className="p-6 border-t bg-gray-50">
            <button
              onClick={handleConsent}
              disabled={!agreedToAll || consentMutation.isPending}
              className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl hover:shadow-2xl hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300 font-bold text-lg flex items-center justify-center gap-2"
            >
              {consentMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>{t('consent:saving')}</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  <span>{t('consent:confirmButton')}</span>
                </>
              )}
            </button>
            <p className="text-xs text-center text-gray-500 mt-3">
              {t('consent:securityNotice')}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
