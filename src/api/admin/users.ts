/**
 * Admin Users API
 */
import adminApi from './client'

export interface UserRole {
  value: string
  label: string
}

export interface UserListItem {
  id: string
  email: string | null
  full_name: string | null
  role: string
  created_at: string
  updated_at: string
  orders_count: number | null
  diagnosis_runs_count: number
}

export interface UserDetail {
  id: string
  cognito_sub: string
  email: string | null
  full_name: string | null
  role: string
  created_at: string
  updated_at: string
  total_orders: number
  total_spent_cents: number
  total_diagnosis_runs: number
  total_media_files: number
  active_entitlements_count: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface UserFilterParams {
  page?: number
  page_size?: number
  role?: string
  search?: string
  created_after?: string
  created_before?: string
  has_orders?: boolean
}

export interface UpdateUserRequest {
  full_name?: string
  role?: string
}

export interface UserStats {
  total_users: number
  users_by_role: Record<string, number>
  new_users_last_30_days: number
  active_users_last_30_days: number
}

export async function getUsers(params: UserFilterParams = {}): Promise<PaginatedResponse<UserListItem>> {
  const response = await adminApi.get('/users/', { params })
  return response.data
}

export async function getUser(userId: string): Promise<UserDetail> {
  const response = await adminApi.get(`/users/${userId}`)
  return response.data
}

export async function updateUser(userId: string, data: UpdateUserRequest): Promise<UserDetail> {
  const response = await adminApi.patch(`/users/${userId}`, data)
  return response.data
}

export async function deleteUser(userId: string): Promise<void> {
  await adminApi.delete(`/users/${userId}`)
}

export async function getUserStats(): Promise<UserStats> {
  const response = await adminApi.get('/users/stats')
  return response.data
}

export interface SyncCognitoNamesResponse {
  message: string
  updated: number
  created: number
  failed: number
  total_checked: number
  updated_users?: Array<{ id: string; email: string; full_name: string }>
}

export async function syncCognitoNames(): Promise<SyncCognitoNamesResponse> {
  const response = await adminApi.post('/users/sync-cognito-names')
  return response.data
}

export const USER_ROLES: UserRole[] = [
  { value: 'user', label: 'משתמש רגיל' },
  { value: 'support', label: 'תמיכה' },
  { value: 'analyst', label: 'אנליסט' },
  { value: 'admin', label: 'מנהל' },
  { value: 'super_admin', label: 'מנהל על' },
]
