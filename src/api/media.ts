/**
 * Media API
 */
import api from './client'
import axios from 'axios'

const MEDIA_UPLOAD_API_TIMEOUT_MS = 120000
const S3_UPLOAD_TIMEOUT_MS = 15 * 60 * 1000

export interface InitiateUploadRequest {
  filename: string
  content_type: string
  file_size_bytes: number
}

export interface UploadUrlResponse {
  upload_id: string
  upload_url: string
  upload_fields: Record<string, string>
  s3_key: string
  expires_in_seconds: number
}

export interface MediaAsset {
  id: string
  user_id: string
  s3_key: string
  filename: string
  content_type: string | null
  file_size_bytes: number | null
  status: string
  source: string | null
  created_at: string
}

/**
 * Initiate a video upload
 */
export const initiateUpload = async (
  request: InitiateUploadRequest
): Promise<UploadUrlResponse> => {
  const response = await api.post('/media/upload/initiate', request, {
    timeout: MEDIA_UPLOAD_API_TIMEOUT_MS,
  })
  return response.data
}

/**
 * Upload file directly to S3 using presigned URL
 */
export const uploadToS3 = async (
  url: string,
  fields: Record<string, string>,
  file: File,
  onProgress?: (progress: number) => void
): Promise<void> => {
  const formData = new FormData()
  
  // Add all presigned fields
  Object.entries(fields).forEach(([key, value]) => {
    formData.append(key, value)
  })
  
  // Add file last
  formData.append('file', file)
  
  // Upload to S3
  await axios.post(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: S3_UPLOAD_TIMEOUT_MS,
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100)
        onProgress(progress)
      }
    },
  })
}

/**
 * Mark upload as complete
 */
export const completeUpload = async (uploadId: string): Promise<MediaAsset> => {
  const response = await api.post(`/media/upload/${uploadId}/complete`, undefined, {
    timeout: MEDIA_UPLOAD_API_TIMEOUT_MS,
  })
  return response.data
}

/**
 * Get media asset by ID
 */
export const getMediaAsset = async (mediaId: string): Promise<MediaAsset> => {
  const response = await api.get(`/media/${mediaId}`)
  return response.data
}

/**
 * List all media assets for current user
 */
export const listMyMedia = async (): Promise<MediaAsset[]> => {
  const response = await api.get('/media')
  return response.data
}

/**
 * Get a presigned preview URL for a media asset
 */
export const getMediaPreviewUrl = async (
  mediaId: string
): Promise<{ preview_url: string; content_type: string; expires_in: number }> => {
  const response = await api.get(`/media/${mediaId}/preview-url`)
  return response.data
}

/**
 * Delete media asset
 */
export const deleteMediaAsset = async (mediaId: string): Promise<void> => {
  await api.delete(`/media/${mediaId}`)
}
