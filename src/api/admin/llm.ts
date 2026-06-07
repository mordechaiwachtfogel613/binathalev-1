/**
 * Admin API - LLM Monitoring
 */
import type { LLMErrorsFilterParams, LLMErrorsResponse, LLMStats } from '../../../../shared/contracts/api'
import adminApi from './client'

export async function getLLMErrors(params: LLMErrorsFilterParams = {}): Promise<LLMErrorsResponse> {
  const response = await adminApi.get<LLMErrorsResponse>('/llm/errors', { params })
  return response.data
}

export async function getLLMStats(days?: number): Promise<LLMStats> {
  const response = await adminApi.get<LLMStats>('/llm/stats', {
    params: days !== undefined ? { days } : undefined,
  })
  return response.data
}
