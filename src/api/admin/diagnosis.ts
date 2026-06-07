/**
 * Admin API - Diagnosis Management
 */
import adminApi from './client'

// Types
export interface DiagnosisRunListItem {
  id: string
  user_id: string
  user_email: string | null
  user_full_name: string | null
  product_id: string
  product_title: string
  status: string
  requested_delivery: string
  failure_reason: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
  processing_duration_seconds: number | null
  has_result: boolean
  has_openface: boolean
  llm_jobs_count: number
  llm_calls_count: number
}

export interface OpenFaceAnalysis {
  id: string
  diagnosis_run_id: string
  openface_version: string
  frame_count: number
  processing_ms: number
  // TODO: type this
  analysis_data: any
  created_at: string
}

export interface LLMJob {
  id: string
  diagnosis_run_id: string
  job_type: string
  status: string
  attempt_number: number
  run_after: string | null
  locked_at: string | null
  locked_by: string | null
  created_at: string
  updated_at: string
}

export interface LLMCall {
  id: string
  diagnosis_run_id: string
  job_id: string
  prompt_chain_version_id: string
  status: string
  request_json: Record<string, unknown>
  response_json: Record<string, unknown> | null
  tokens_in: number | null
  tokens_out: number | null
  latency_ms: number | null
  error_json: Record<string, unknown> | null
  created_at: string
}

export interface LLMValidation {
  id: string
  diagnosis_run_id: string
  llm_call_id: string
  result: string
  reasons_json: string[] | null
  created_at: string
}

export interface DiagnosisResult {
  id: string
  diagnosis_run_id: string
  // TODO: type this
  result_json: any
  presentation_media_id: string | null
  created_at: string
}

export interface DiagnosisRunDetail {
  id: string
  user_id: string
  user_email: string | null
  user_full_name: string | null
  product_id: string
  product_title: string
  product_slug: string
  entitlement_id: string | null
  input_media_id: string | null
  status: string
  requested_delivery: string
  failure_reason: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
  processing_duration_seconds: number | null
  openface_analysis: OpenFaceAnalysis | null
  llm_jobs: LLMJob[]
  llm_calls: LLMCall[]
  llm_validations: LLMValidation[]
  result: DiagnosisResult | null
}

export interface DiagnosisRunsListResponse {
  items: DiagnosisRunListItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface DiagnosisStatsResponse {
  total_runs: number
  by_status: Record<string, number>
  avg_processing_seconds: number | null
  success_rate: number
  failed_last_24h: number
}

export interface DiagnosisRetryLogEntry {
  id: string
  attempt_number: number
  failure_reason: string
  failed_at: string
}

export interface DiagnosisFilterParams {
  status?: string
  product_id?: string
  user_id?: string
  date_from?: string
  date_to?: string
  search?: string
  page?: number
  page_size?: number
}

// API Functions
export async function getDiagnosisRuns(params: DiagnosisFilterParams = {}): Promise<DiagnosisRunsListResponse> {
  const response = await adminApi.get('/diagnosis', { params })
  return response.data
}

export async function getDiagnosisRun(runId: string): Promise<DiagnosisRunDetail> {
  const response = await adminApi.get(`/diagnosis/${runId}`)
  return response.data
}

export async function getDiagnosisStats(): Promise<DiagnosisStatsResponse> {
  const response = await adminApi.get('/diagnosis/stats')
  return response.data
}

export async function retryDiagnosisRun(runId: string): Promise<{ message: string; run_id: string }> {
  const response = await adminApi.post(`/diagnosis/${runId}/retry`)
  return response.data
}

export async function deleteDiagnosisRun(runId: string): Promise<{ message: string }> {
  const response = await adminApi.delete(`/diagnosis/${runId}`)
  return response.data
}

export async function getDiagnosisRetryLog(runId: string): Promise<DiagnosisRetryLogEntry[]> {
  const response = await adminApi.get(`/diagnosis/${runId}/retry-log`)
  return response.data
}
