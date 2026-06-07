/**
 * Admin Settings API
 */
import adminApi from './client'
import type { SystemSettings, UpdateSystemSettingsRequest } from '../../../../shared/contracts/api'

export async function getSystemSettings(): Promise<SystemSettings> {
  const response = await adminApi.get<SystemSettings>('/settings')
  return response.data
}

export async function updateSystemSettings(
  data: UpdateSystemSettingsRequest
): Promise<SystemSettings> {
  const response = await adminApi.patch<SystemSettings>('/settings', data)
  return response.data
}
