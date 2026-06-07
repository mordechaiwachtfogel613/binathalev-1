/**
 * Summary Cards API
 */
import api from './client'
import type { SummaryCardsResponse } from '../../../shared/contracts/api'

export async function getSummaryCards(diagnosisId: string): Promise<SummaryCardsResponse> {
  const response = await api.get<SummaryCardsResponse>(`/diagnosis/${diagnosisId}/summary-cards`)
  return response.data
}

export async function regenerateSummaryCards(diagnosisId: string): Promise<void> {
  await api.post(`/diagnosis/${diagnosisId}/summary-cards/regenerate`)
}
