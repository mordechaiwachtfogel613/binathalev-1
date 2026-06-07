/**
 * Admin Blog API
 */
import adminApi from './client'

/** Bilingual JSONB field: { he: string, en: string } */
export interface I18nField {
  he: string
  en: string
}

export type BlogPostStatus = 'draft' | 'published' | 'archived'
export type BlogPostLanguage = 'he' | 'en'

// ─────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────

export interface BlogCategory {
  id: string
  slug: string
  name: I18nField
  description: I18nField | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CreateBlogCategoryData {
  slug: string
  name: I18nField
  description?: I18nField | null
  sort_order?: number
  is_active?: boolean
}

export interface UpdateBlogCategoryData {
  slug?: string
  name?: I18nField
  description?: I18nField | null
  sort_order?: number
  is_active?: boolean
}

export async function getBlogCategories(includeInactive = false): Promise<BlogCategory[]> {
  const response = await adminApi.get('/blog/categories', {
    params: { include_inactive: includeInactive }
  })
  return response.data
}

export async function getBlogCategory(id: string): Promise<BlogCategory> {
  const response = await adminApi.get(`/blog/categories/${id}`)
  return response.data
}

export async function createBlogCategory(data: CreateBlogCategoryData): Promise<BlogCategory> {
  const response = await adminApi.post('/blog/categories', data)
  return response.data
}

export async function updateBlogCategory(id: string, data: UpdateBlogCategoryData): Promise<BlogCategory> {
  const response = await adminApi.put(`/blog/categories/${id}`, data)
  return response.data
}

export async function deleteBlogCategory(id: string): Promise<void> {
  await adminApi.delete(`/blog/categories/${id}`)
}

// ─────────────────────────────────────────────────────────
// POSTS
// ─────────────────────────────────────────────────────────

export interface BlogPostListItem {
  id: string
  slug: string
  title: I18nField
  excerpt: I18nField | null
  featured_image_url: string | null
  author_name: I18nField | null
  language: BlogPostLanguage
  category_id: string | null
  category: BlogCategory | null
  status: BlogPostStatus
  is_featured: boolean
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface BlogPostDetail extends BlogPostListItem {
  content: I18nField
  meta_title: I18nField | null
  meta_description: I18nField | null
}

export interface PaginatedBlogPosts {
  items: BlogPostListItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface BlogPostFilters {
  page?: number
  page_size?: number
  status?: BlogPostStatus
  language?: BlogPostLanguage
  category_id?: string
  is_featured?: boolean
  search?: string
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

export interface CreateBlogPostData {
  slug: string
  title: I18nField
  excerpt?: I18nField | null
  content: I18nField
  featured_image_url?: string | null
  author_name?: I18nField | null
  language?: BlogPostLanguage
  category_id?: string | null
  status?: BlogPostStatus
  is_featured?: boolean
  published_at?: string | null
  meta_title?: I18nField | null
  meta_description?: I18nField | null
}

export interface UpdateBlogPostData {
  slug?: string
  title?: I18nField
  excerpt?: I18nField | null
  content?: I18nField
  featured_image_url?: string | null
  author_name?: I18nField | null
  language?: BlogPostLanguage
  category_id?: string | null
  status?: BlogPostStatus
  is_featured?: boolean
  published_at?: string | null
  meta_title?: I18nField | null
  meta_description?: I18nField | null
}

export async function getBlogPosts(filters: BlogPostFilters = {}): Promise<PaginatedBlogPosts> {
  const response = await adminApi.get('/blog/posts', { params: filters })
  return response.data
}

export async function getBlogPost(id: string): Promise<BlogPostDetail> {
  const response = await adminApi.get(`/blog/posts/${id}`)
  return response.data
}

export async function createBlogPost(data: CreateBlogPostData): Promise<BlogPostDetail> {
  const response = await adminApi.post('/blog/posts', data)
  return response.data
}

export async function updateBlogPost(id: string, data: UpdateBlogPostData): Promise<BlogPostDetail> {
  const response = await adminApi.put(`/blog/posts/${id}`, data)
  return response.data
}

export async function deleteBlogPost(id: string): Promise<void> {
  await adminApi.delete(`/blog/posts/${id}`)
}

// ─────────────────────────────────────────────────────────
// IMAGE UPLOAD
// ─────────────────────────────────────────────────────────

export interface ImageUploadInitiateRequest {
  filename: string
  content_type: string
  file_size_bytes: number
}

export interface ImageUploadResponse {
  upload_url: string
  upload_fields: Record<string, string>
  image_url: string
  s3_key: string
  expires_in_seconds: number
}

export async function initiateImageUpload(
  data: ImageUploadInitiateRequest,
): Promise<ImageUploadResponse> {
  const response = await adminApi.post('/blog/images/upload-url', data)
  return response.data
}

export async function uploadImageToS3(
  uploadUrl: string,
  uploadFields: Record<string, string>,
  file: File,
  onProgress?: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    Object.entries(uploadFields).forEach(([key, value]) => {
      formData.append(key, value)
    })
    formData.append('file', file)

    const xhr = new XMLHttpRequest()

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      })
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`))
      }
    })

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')))
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')))

    xhr.open('POST', uploadUrl)
    xhr.send(formData)
  })
}
