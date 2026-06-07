import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createShare, listDiagnosisShares, revokeShare } from '@/api/shares'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useConfirmDialog } from '@/hooks/useConfirmDialog'
import { ConfirmDialog } from '@/components/ui'
import { X, Clipboard, Check, Share2, Users, Sparkles, Eye, Download as DownloadIcon } from 'lucide-react'

interface ShareDialogProps {
  diagnosisId: string
  onClose: () => void
}

export default function ShareDialog({ diagnosisId, onClose }: ShareDialogProps) {
  const [permissions, setPermissions] = useState<'view_only' | 'download_allowed'>('view_only')
  const [expiresIn, setExpiresIn] = useState<number | null>(null)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation(['share', 'common'])
  const { handleError } = useErrorHandler()
  const { dialogProps: revokeDialogProps, confirm: confirmRevoke } = useConfirmDialog()

  // Fetch existing shares
  const { data: shares, isLoading } = useQuery({
    queryKey: ['shares', diagnosisId],
    queryFn: () => listDiagnosisShares(diagnosisId),
  })

  // Create share mutation
  const createShareMutation = useMutation({
    mutationFn: createShare,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shares', diagnosisId] })
    },
    onError: (err: unknown) => {
      handleError(err)
    },
  })

  // Revoke share mutation
  const revokeShareMutation = useMutation({
    mutationFn: revokeShare,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shares', diagnosisId] })
    },
    onError: (err: unknown) => {
      handleError(err)
    },
  })

  const handleCreateShare = () => {
    createShareMutation.mutate({
      diagnosis_run_id: diagnosisId,
      permissions,
      expires_in_hours: expiresIn || undefined,
    })
  }

  const handleCopyLink = async (shareUrl: string, token: string) => {
    await navigator.clipboard.writeText(shareUrl)
    setCopiedToken(token)
    setTimeout(() => setCopiedToken(null), 2000)
  }

  const handleRevoke = async (shareId: string) => {
    const ok = await confirmRevoke({ title: t('share:dialog.confirmRevoke'), destructive: true })
    if (!ok) return
    revokeShareMutation.mutate(shareId)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString(i18n.language === 'he' ? 'he-IL' : 'en-US', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <>
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" dir={i18n.dir()}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-start p-6 border-b bg-gradient-to-br from-purple-50 to-pink-50">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900">{t('share:dialog.title')}</h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-purple-600">
              <Users className="w-4 h-4" />
              <span>{t('share:dialog.socialProof')}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Create New Share */}
        <div className="p-6 border-b bg-gradient-to-br from-blue-50 to-purple-50">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <h3 className="text-lg font-bold text-gray-900">{t('share:dialog.createLink')}</h3>
          </div>
          
          <div className="space-y-4">
            {/* Permissions */}
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-3">
                {t('share:dialog.whatToShare')}
              </label>
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-2xl hover:border-purple-400 hover:bg-white transition-all cursor-pointer">
                  <input
                    type="radio"
                    value="view_only"
                    checked={permissions === 'view_only'}
                    onChange={(e) => setPermissions(e.target.value as 'view_only')}
                    className="w-5 h-5 text-purple-600"
                  />
                  <Eye className="w-5 h-5 text-blue-600" />
                  <div>
                    <span className="font-semibold text-gray-900">{t('share:dialog.viewOnly')}</span>
                    <p className="text-xs text-gray-600">{t('share:dialog.viewOnlyDesc')}</p>
                  </div>
                </label>
                <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-2xl hover:border-purple-400 hover:bg-white transition-all cursor-pointer">
                  <input
                    type="radio"
                    value="download_allowed"
                    checked={permissions === 'download_allowed'}
                    onChange={(e) => setPermissions(e.target.value as 'download_allowed')}
                    className="w-5 h-5 text-purple-600"
                  />
                  <DownloadIcon className="w-5 h-5 text-green-600" />
                  <div>
                    <span className="font-semibold text-gray-900">{t('share:dialog.viewAndDownload')}</span>
                    <p className="text-xs text-gray-600">{t('share:dialog.viewAndDownloadDesc')}</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Expiration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('share:dialog.expiry')}
              </label>
              <select
                value={expiresIn || ''}
                onChange={(e) => setExpiresIn(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="">{t('share:dialog.noExpiry')}</option>
                <option value="1">{t('share:dialog.oneHour')}</option>
                <option value="24">{t('share:dialog.twentyFourHours')}</option>
                <option value="168">{t('share:dialog.oneWeek')}</option>
                <option value="720">{t('share:dialog.thirtyDays')}</option>
              </select>
            </div>

            <button
              onClick={handleCreateShare}
              disabled={createShareMutation.isPending}
              className="group w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl hover:shadow-2xl hover:scale-105 disabled:bg-gray-400 transition-all duration-300 font-bold text-lg flex items-center justify-center gap-2"
            >
              {createShareMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>{t('share:dialog.creating')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  <span>{t('share:dialog.createAndShare')}</span>
                </>
              )}
            </button>

            {createShareMutation.isError && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-2xl">
                <p className="text-red-700 text-sm font-medium">
                  {t('share:dialog.error')} {(createShareMutation.error as Error).message}
                </p>
              </div>
            )}
            
            {createShareMutation.isSuccess && (
              <div className="p-4 bg-green-50 border-2 border-green-200 rounded-2xl animate-fade-in">
                <p className="text-green-700 text-sm font-medium text-center">
                  {t('share:dialog.linkCreated')}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Existing Shares */}
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">{t('share:dialog.existingLinks')}</h3>
          
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            </div>
          ) : shares && shares.length > 0 ? (
            <div className="space-y-3">
              {shares.map((share) => (
                <div
                  key={share.id}
                  className={`p-4 border rounded-lg ${
                    share.revoked_at ? 'bg-gray-100 border-gray-300' : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          share.revoked_at
                            ? 'bg-red-100 text-red-800'
                            : share.expires_at && new Date(share.expires_at) < new Date()
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {share.revoked_at
                            ? t('share:dialog.revoked')
                            : share.expires_at && new Date(share.expires_at) < new Date()
                            ? t('share:dialog.expired')
                            : t('share:dialog.active')}
                        </span>
                        <span className="text-xs text-gray-500">
                          {share.permissions === 'download_allowed' ? t('share:dialog.viewAndDownload') : t('share:dialog.viewOnly')}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {t('share:dialog.createdDate')} {formatDate(share.created_at)}
                      </p>
                      {share.expires_at && (
                        <p className="text-sm text-gray-600">
                          {t('share:dialog.expiryDate')} {formatDate(share.expires_at)}
                        </p>
                      )}
                    </div>
                    
                    {!share.revoked_at && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleCopyLink(share.share_url, share.share_token)}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                          title={t('share:dialog.copyLink')}
                        >
                          {copiedToken === share.share_token ? (
                            <Check className="h-5 w-5 text-green-600" />
                          ) : (
                            <Clipboard className="h-5 w-5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleRevoke(share.id)}
                          disabled={revokeShareMutation.isPending}
                          className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        >
                          {t('share:dialog.revoke')}
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {!share.revoked_at && (
                    <div className="mt-2 p-2 bg-gray-50 rounded text-xs font-mono break-all">
                      {share.share_url}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              {t('share:dialog.noLinks')}
            </p>
          )}
        </div>
      </div>
    </div>
    <ConfirmDialog {...revokeDialogProps} />
    </>
  )
}
