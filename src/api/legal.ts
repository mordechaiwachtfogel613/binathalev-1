/**
 * Legal API
 */
import api from './client'

export interface LegalDocument {
  id: string
  doc_type: string
  version: number
  title: string
  content: string
  effective_date: string
  created_at: string
}

export interface Consent {
  id: string
  user_id: string
  document_id: string
  consented_at: string
}

export interface ActiveDocuments {
  terms_of_service: LegalDocument | null
  privacy_policy: LegalDocument | null
  consent_form: LegalDocument | null
  user_has_consented: boolean
}

/**
 * Get active legal documents
 */
export const getActiveDocuments = async (): Promise<ActiveDocuments> => {
  const response = await api.get('/legal/active')
  return response.data
}

/**
 * Consent to a specific document
 */
export const createConsent = async (documentId: string): Promise<Consent> => {
  const response = await api.post('/legal/consent', { document_id: documentId })
  return response.data
}

/**
 * Consent to all active documents
 */
export const consentToAll = async (): Promise<{ success: boolean; consented_to: string[] }> => {
  const response = await api.post('/legal/consent-all')
  return response.data
}

/**
 * Get my consents
 */
export const getMyConsents = async (): Promise<Consent[]> => {
  const response = await api.get('/legal/my-consents')
  return response.data
}
