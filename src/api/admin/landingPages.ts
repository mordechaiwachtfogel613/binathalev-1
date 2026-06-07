/**
 * Admin Landing Pages API
 */
import adminApi from './client'
import type { AdminLandingPage, AdminLandingPageWriteRequest, LandingPageSource } from '@shared/contracts/api'

export type { AdminLandingPage, AdminLandingPageWriteRequest, LandingPageSource }

// ─── API functions ────────────────────────────────────────

export const listLandingPages = async (): Promise<AdminLandingPage[]> => {
  const response = await adminApi.get<AdminLandingPage[]>('/landing-pages')
  return response.data
}

export const getLandingPage = async (id: string): Promise<AdminLandingPage> => {
  const response = await adminApi.get<AdminLandingPage>(`/landing-pages/${id}`)
  return response.data
}

export const createLandingPage = async (
  body: AdminLandingPageWriteRequest,
): Promise<AdminLandingPage> => {
  const response = await adminApi.post<AdminLandingPage>('/landing-pages', body)
  return response.data
}

export const updateLandingPage = async (
  id: string,
  body: Partial<AdminLandingPageWriteRequest>,
): Promise<AdminLandingPage> => {
  const response = await adminApi.patch<AdminLandingPage>(`/landing-pages/${id}`, body)
  return response.data
}

export const deleteLandingPage = async (id: string): Promise<void> => {
  await adminApi.delete(`/landing-pages/${id}`)
}

export const uploadLandingPageHtml = async (
  id: string,
  file: File,
  onProgress?: (progress: number) => void,
): Promise<AdminLandingPage> => {
  const formData = new FormData()
  formData.append('file', file)
  const response = await adminApi.post<AdminLandingPage>(`/landing-pages/${id}/html`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress
      ? (e) => {
          if (e.total) onProgress(Math.round((e.loaded * 100) / e.total))
        }
      : undefined,
  })
  return response.data
}

export const deleteLandingPageHtml = async (id: string): Promise<void> => {
  await adminApi.delete(`/landing-pages/${id}/html`)
}
