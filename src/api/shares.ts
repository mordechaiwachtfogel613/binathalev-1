/**
 * Shares API
 */
import api from './client'

export interface CreateShareRequest {
  diagnosis_run_id: string
  permissions: 'view_only' | 'download_allowed'
  expires_in_hours?: number
}

export interface Share {
  id: string
  diagnosis_run_id: string
  share_token: string
  share_url: string
  permissions: string
  expires_at: string | null
  created_at: string
  revoked_at: string | null
}

export interface SharedResult {
  diagnosis_run_id: string
  // TODO: type this
  result_json: any
  presentation_url: string | null
  product_title: string
  product_id: string | null
  diagnosis_date: string
  permissions: string
  owner_name: string | null
}

/**
 * Build the public share URL from a token, using the current frontend origin.
 */
export const buildShareUrl = (shareToken: string): string =>
  `${window.location.origin}/shared/${shareToken}`

/**
 * Create a share link for a diagnosis
 */
export const createShare = async (
  request: CreateShareRequest
): Promise<Share> => {
  const response = await api.post('/shares', request)
  const share: Share = response.data
  // Override the backend-generated URL with one built from the current origin
  share.share_url = buildShareUrl(share.share_token)
  return share
}

/**
 * List all shares for a diagnosis (with corrected share_url)
 */
export const listDiagnosisShares = async (diagnosisId: string): Promise<Share[]> => {
  const response = await api.get(`/shares/diagnosis/${diagnosisId}/shares`)
  return (response.data as Share[]).map(s => ({
    ...s,
    share_url: buildShareUrl(s.share_token),
  }))
}

/**
 * Get shared result by token (public endpoint)
 */
export const getSharedResult = async (shareToken: string): Promise<SharedResult> => {
  const response = await api.get(`/shares/${shareToken}`)
  return response.data
}

/**
 * Revoke a share link
 */
export const revokeShare = async (shareId: string): Promise<void> => {
  await api.delete(`/shares/${shareId}`)
}
