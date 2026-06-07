/**
 * Admin Dashboard API
 */
import adminApi from './client'

export interface DashboardStats {
  total_users: number
  new_users_today: number
  new_users_this_week: number
  new_users_this_month: number
  total_orders: number
  completed_orders: number
  pending_orders: number
  failed_orders: number
  total_revenue_cents: number
  revenue_today_cents: number
  revenue_this_week_cents: number
  revenue_this_month_cents: number
  /** Revenue breakdown by currency, e.g. { ILS: 150000, USD: 0 } */
  revenue_by_currency: Record<string, number>
  total_diagnosis_runs: number
  runs_today: number
  runs_this_week: number
  runs_this_month: number
  completed_runs: number
  processing_runs: number
  failed_runs: number
  success_rate: number
  avg_processing_time_seconds: number | null
  total_llm_calls: number
  total_tokens_used: number
  total_media_files: number
  total_storage_bytes: number
}

export interface DiagnosisRunsByDay {
  date: string
  total: number
  completed: number
  failed: number
  processing: number
}

export interface RevenueByDay {
  date: string
  amount_cents: number
  orders_count: number
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const response = await adminApi.get('/dashboard/stats')
  return response.data
}

export async function getRunsByDay(days: number = 30): Promise<DiagnosisRunsByDay[]> {
  const response = await adminApi.get('/dashboard/runs-by-day', {
    params: { days }
  })
  return response.data
}

export async function getRevenueByDay(days: number = 30): Promise<RevenueByDay[]> {
  const response = await adminApi.get('/dashboard/revenue-by-day', {
    params: { days }
  })
  return response.data
}
