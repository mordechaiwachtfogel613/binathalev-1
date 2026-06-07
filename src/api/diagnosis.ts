/**
 * Diagnosis API
 */
import api from './client'

export interface MediaItemRequest {
  media_id: string
  slot_number: number
}

export interface MediaItemResponse {
  media_id: string
  slot_number: number
  slot_label: string
}

export interface CreateDiagnosisRequest {
  product_id: string
  order_id?: string
  /** @deprecated Use media_items instead */
  media_id?: string
  media_items?: MediaItemRequest[]
  delivery_type?: 'wait_on_site' | 'email_link'
  /** UI language the user is in. LLM output will be in this language. */
  language?: 'he' | 'en'
}

export interface DiagnosisRun {
  id: string
  user_id: string
  product_id: string
  product_title: string
  status: string
  /** @deprecated Use input_media_items instead */
  input_media_id: string | null
  input_media_items: MediaItemResponse[]
  created_at: string
  updated_at: string
  completed_at: string | null
  failure_reason: string | null
  current_step?: string
  progress?: number
  // Real prompt-level progress
  total_prompts?: number
  completed_prompts?: number
  current_prompt_step_no?: number | null
  current_step_title?: string | null
}

export interface DiagnosisResult {
  id: string
  diagnosis_run_id: string
  // TODO: type this
  result_json: any
  presentation_url: string | null
  book_presentation_url?: string | null
  created_at: string
}

export interface BookOrderStatus {
  id: string
  diagnosis_run_id: string
  order_id: string
  provider: string
  provider_order_id: string | null
  status: string
  tracking_number: string | null
  tracking_url: string | null
  failure_reason: string | null
  submitted_at: string | null
  printed_at: string | null
  shipped_at: string | null
  delivered_at: string | null
  updated_at: string
}

/**
 * Create a new diagnosis run
 */
export const createDiagnosis = async (
  request: CreateDiagnosisRequest
): Promise<DiagnosisRun> => {
  const response = await api.post('/diagnosis', request)
  return response.data
}

/**
 * Get diagnosis run by ID
 */
export const getDiagnosis = async (diagnosisId: string): Promise<DiagnosisRun> => {
  const response = await api.get(`/diagnosis/${diagnosisId}`)
  return response.data
}

/**
 * List all diagnosis runs for current user
 */
export const listMyDiagnosis = async (): Promise<DiagnosisRun[]> => {
  const response = await api.get('/diagnosis')
  return response.data
}

/**
 * Get diagnosis result
 */
export const getDiagnosisResult = async (
  diagnosisId: string
): Promise<DiagnosisResult> => {
  const response = await api.get(`/diagnosis/${diagnosisId}/result`)
  return response.data
}

export const getBookOrderStatus = async (
  diagnosisId: string
): Promise<BookOrderStatus> => {
  const response = await api.get(`/diagnosis/${diagnosisId}/book-order`)
  return response.data
}

/**
 * Get presentation download URL
 */
export const getDownloadUrl = async (
  diagnosisId: string
): Promise<{ download_url: string; expires_in: number; content_type: string; size_bytes: number }> => {
  const response = await api.get(`/diagnosis/${diagnosisId}/download`)
  return response.data
}

/**
 * Delete a diagnosis run
 */
export const deleteDiagnosis = async (diagnosisId: string): Promise<void> => {
  await api.delete(`/diagnosis/${diagnosisId}`)
}

/**
 * Create a mock media asset for testing (DEV ONLY)
 */
export const createMockMedia = async (mediaId: string): Promise<any> => {
  const response = await api.post(`/media/dev/mock?media_id=${mediaId}`)
  return response.data
}

/**
 * Complete a diagnosis for testing (DEV ONLY)
 */
export const completeDiagnosisDev = async (diagnosisId: string): Promise<any> => {
  const response = await api.post(`/diagnosis/${diagnosisId}/dev/complete`)
  return response.data
}
