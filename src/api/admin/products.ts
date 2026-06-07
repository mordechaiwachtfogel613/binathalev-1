/**
 * Admin Products API
 */
import adminApi from './client'

/** Bilingual JSONB field: { he: string, en: string } */
export interface I18nField {
  he: string
  en: string
}

export interface CategoryItem {
  id: string
  slug: string
  name: I18nField
  description: I18nField | null
  sort_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  product_count?: number
}

export interface ProductListItem {
  id: string
  slug: string
  title: I18nField
  description: I18nField | null
  is_active: boolean
  sort_order: number
  created_at: string
  active_price_cents: number | null
  currency: string | null
  total_purchases: number
  total_runs: number
  categories: CategoryItem[]
}

export interface VideoSlotConfig {
  slot_number: number
  label: string
  instructions?: string | null
}

export interface GeminiGenerationConfig {
  temperature: number
  max_output_tokens: number
  top_p: number | null
  top_k: number | null
  thinking_budget: number | null
  include_thoughts: boolean
  candidate_count: number
  presence_penalty: number | null
  frequency_penalty: number | null
  seed: number | null
  stop_sequences: string[] | null
}

/** BookPod sheet types — see Appendix A */
export type BookPodSheetType =
  | 'white70' | 'white80' | 'white90' | 'white110'
  | 'cream80' | 'cream110'
  | 'chromo115' | 'chromo130' | 'chromo170'

export type BookPodPrintColor = 'bw' | 'color'
export type BookPodLamination = 'none' | 'flat' | 'matt'
export type BookPodFinish = 'soft'
export type BookPodReadingDirection = 'left' | 'right'

export interface BookPodConfig {
  title?: string | null
  author?: string | null
  language?: string | null
  printcolor?: BookPodPrintColor | null
  sheettype?: BookPodSheetType | null
  laminationtype?: BookPodLamination | null
  finishtype?: BookPodFinish | null
  readingdirection?: BookPodReadingDirection | null
  width?: number | null
  height?: number | null
  bleed?: boolean | null
  status?: boolean | null
  publisher?: string | null
  category?: string[] | null
  subcategory?: string[] | null
  keywords?: string | null
  description?: string | null
}

export interface BookFontDefinition {
  family: string
  url: string
  weight?: string | null
  style?: 'normal' | 'italic' | 'oblique' | null
  format?: 'woff2' | 'woff' | 'truetype' | 'opentype' | null
}

export interface BookPageNumbersConfig {
  enabled: boolean
  format: 'decimal' | 'lower-roman' | 'upper-roman' | 'lower-alpha' | 'upper-alpha'
  start_from_page: number
  position:
    | 'bottom-center' | 'bottom-left' | 'bottom-right'
    | 'top-center' | 'top-left' | 'top-right'
}

export interface BookLayoutConfig {
  fonts: BookFontDefinition[]
  page_numbers: BookPageNumbersConfig
  front_matter_html: string | null
  back_matter_html: string | null
}

export interface ProductEmailAttachment {
  s3_key: string
  s3_bucket: string
  filename: string
  content_type: string
}

export interface ProductAnalysisConfig {
  id: string
  product_id: string
  frame_count: number
  frame_interval_ms: number
  include_openface: boolean
  default_model: string
  pre_analysis_model: string
  result_layout: string
  requires_shipping: boolean
  show_summary_cards: boolean
  cover_template: string | null
  layout_template: string | null
  diagnosis_content_template_html: string | null
  front_cover_template_html: string | null
  back_cover_template_html: string | null
  front_cover_pdf_media_id: string | null
  back_cover_pdf_media_id: string | null
  bookpod_config: BookPodConfig | null
  book_layout_config: BookLayoutConfig | null
  is_active: boolean
  video_slots: VideoSlotConfig[]
  llm_generation_config: GeminiGenerationConfig
  pre_analysis_llm_config: GeminiGenerationConfig
  email_attachments: ProductEmailAttachment[]
  created_at: string
}

export interface ProductPrice {
  id: string
  product_id: string
  currency: string
  amount_cents: number
  prices: Record<string, number> | null  // {"ILS": 9900, "USD": 2900}
  is_active: boolean
  created_at: string
}

export interface PromptStep {
  id: string
  prompt_chain_version_id: string
  step_no: number
  role: 'system' | 'user' | 'developer'
  title?: string
  template_text: string
  created_at: string
}

export interface PromptChainVersion {
  id: string
  product_id: string
  purpose: 'generation' | 'validation'
  version_no: number
  created_at: string
  published_at: string | null
  created_by_user_id: string | null
  steps: PromptStep[]
}

export interface PromptChainVersionList {
  id: string
  product_id: string
  purpose: 'generation' | 'validation'
  version_no: number
  created_at: string
  published_at: string | null
  created_by_user_id: string | null
  step_count: number
}

export interface ProductDetail {
  id: string
  slug: string
  title: I18nField
  description: I18nField | null
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
  active_config: ProductAnalysisConfig | null
  active_price: ProductPrice | null
  all_prices: ProductPrice[]
  all_configs: ProductAnalysisConfig[]
  all_prompt_chains: PromptChainVersionList[]
  categories: CategoryItem[]
  total_purchases: number
  total_runs: number
  total_revenue_cents: number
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

export interface ProductFilterParams {
  page?: number
  page_size?: number
  is_active?: boolean
  search?: string
  category_id?: string
}

export interface CreateProductRequest {
  slug: string
  title: I18nField
  description?: I18nField
  is_active?: boolean
  sort_order?: number
  category_ids?: string[]
  currency?: string
  amount_cents?: number
  frame_count?: number
  frame_interval_ms?: number
  include_openface?: boolean
  default_model?: string
  pre_analysis_model?: string
}

export interface UpdateProductRequest {
  title?: I18nField
  description?: I18nField
  is_active?: boolean
  sort_order?: number
  category_ids?: string[]
}

export interface CreatePriceRequest {
  ils_cents: number
  usd_cents?: number
  is_active?: boolean
}

export interface UpdatePriceRequest {
  ils_cents?: number
  usd_cents?: number
  is_active?: boolean
}

export interface CreateConfigRequest {
  frame_count: number
  frame_interval_ms: number
  include_openface: boolean
  default_model: string
  pre_analysis_model: string
  result_layout?: string
  requires_shipping?: boolean
  show_summary_cards?: boolean
  cover_template?: string | null
  layout_template?: string | null
  diagnosis_content_template_html?: string | null
  front_cover_pdf_media_id?: string | null
  back_cover_pdf_media_id?: string | null
  bookpod_config?: BookPodConfig | null
  book_layout_config?: BookLayoutConfig | null
  is_active?: boolean
  video_slots?: VideoSlotConfig[]
  llm_generation_config?: Partial<GeminiGenerationConfig>
  pre_analysis_llm_config?: Partial<GeminiGenerationConfig>
}

export interface UpdateConfigRequest {
  frame_count?: number
  frame_interval_ms?: number
  include_openface?: boolean
  default_model?: string
  pre_analysis_model?: string
  result_layout?: string
  requires_shipping?: boolean
  show_summary_cards?: boolean
  cover_template?: string | null
  layout_template?: string | null
  diagnosis_content_template_html?: string | null
  front_cover_pdf_media_id?: string | null
  back_cover_pdf_media_id?: string | null
  bookpod_config?: BookPodConfig | null
  book_layout_config?: BookLayoutConfig | null
  is_active?: boolean
  video_slots?: VideoSlotConfig[]
  llm_generation_config?: Partial<GeminiGenerationConfig>
  pre_analysis_llm_config?: Partial<GeminiGenerationConfig>
}

export interface ProductStats {
  total_products: number
  active_products: number
  total_revenue_cents: number
  most_purchased_product: {
    id: string
    title: string
    purchase_count: number
  } | null
}

// Products
export async function getProducts(params: ProductFilterParams = {}): Promise<PaginatedResponse<ProductListItem>> {
  const response = await adminApi.get('/products', { params })
  return response.data
}

export async function getProduct(productId: string): Promise<ProductDetail> {
  const response = await adminApi.get(`/products/${productId}`)
  return response.data
}

export async function createProduct(data: CreateProductRequest): Promise<ProductDetail> {
  const response = await adminApi.post('/products', data)
  return response.data
}

export async function updateProduct(productId: string, data: UpdateProductRequest): Promise<ProductDetail> {
  const response = await adminApi.patch(`/products/${productId}`, data)
  return response.data
}

export async function deleteProduct(productId: string): Promise<void> {
  await adminApi.delete(`/products/${productId}`)
}

export async function getProductStats(): Promise<ProductStats> {
  const response = await adminApi.get('/products/stats')
  return response.data
}

// Prices
export async function createProductPrice(productId: string, data: CreatePriceRequest): Promise<ProductPrice> {
  const response = await adminApi.post(`/products/${productId}/prices`, data)
  return response.data
}

export async function updateProductPrice(
  productId: string,
  priceId: string,
  data: UpdatePriceRequest
): Promise<ProductPrice> {
  const response = await adminApi.patch(`/products/${productId}/prices/${priceId}`, data)
  return response.data
}

// Configs
export async function createAnalysisConfig(productId: string, data: CreateConfigRequest): Promise<ProductAnalysisConfig> {
  const response = await adminApi.post(`/products/${productId}/configs`, data)
  return response.data
}

export async function updateAnalysisConfig(
  productId: string,
  configId: string,
  data: UpdateConfigRequest
): Promise<ProductAnalysisConfig> {
  const response = await adminApi.patch(`/products/${productId}/configs/${configId}`, data)
  return response.data
}

export async function downloadDiagnosisContentTemplate(): Promise<void> {
  const response = await adminApi.get('/products/templates/diagnosis-content-template.html', {
    responseType: 'blob',
  })
  const url = URL.createObjectURL(response.data as Blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'diagnosis-content-template.html'
  a.click()
  URL.revokeObjectURL(url)
}

export async function downloadDiagnosisContentTemplateGold(): Promise<void> {
  const response = await adminApi.get('/products/templates/diagnosis-content-template-gold.html', {
    responseType: 'blob',
  })
  const url = URL.createObjectURL(response.data as Blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'diagnosis-content-template-gold.html'
  a.click()
  URL.revokeObjectURL(url)
}

// Prompt Chains
export interface CreatePromptChainRequest {
  purpose: 'generation' | 'validation'
}

export interface CreatePromptStepRequest {
  step_no: number
  role: 'system' | 'user' | 'developer'
  title?: string
  template_text: string
}

export interface UpdatePromptStepRequest {
  role?: 'system' | 'user' | 'developer'
  title?: string
  template_text?: string
}

export interface UpdatePromptChainStepsRequest {
  steps: CreatePromptStepRequest[]
}

export async function getPromptChains(
  productId: string,
  purpose?: 'generation' | 'validation'
): Promise<PromptChainVersionList[]> {
  const response = await adminApi.get(`/products/${productId}/prompt-chains`, {
    params: purpose ? { purpose } : undefined
  })
  return response.data
}

export async function getPromptChain(productId: string, chainId: string): Promise<PromptChainVersion> {
  const response = await adminApi.get(`/products/${productId}/prompt-chains/${chainId}`)
  return response.data
}

export async function createPromptChain(
  productId: string,
  data: CreatePromptChainRequest
): Promise<PromptChainVersion> {
  const response = await adminApi.post(`/products/${productId}/prompt-chains`, data)
  return response.data
}

export async function createPromptStep(
  productId: string,
  chainId: string,
  data: CreatePromptStepRequest
): Promise<PromptStep> {
  const response = await adminApi.post(`/products/${productId}/prompt-chains/${chainId}/steps`, data)
  return response.data
}

export async function updatePromptStep(
  productId: string,
  chainId: string,
  stepId: string,
  data: UpdatePromptStepRequest
): Promise<PromptStep> {
  const response = await adminApi.patch(`/products/${productId}/prompt-chains/${chainId}/steps/${stepId}`, data)
  return response.data
}

export async function updateAllPromptSteps(
  productId: string,
  chainId: string,
  data: UpdatePromptChainStepsRequest
): Promise<PromptChainVersion> {
  const response = await adminApi.put(`/products/${productId}/prompt-chains/${chainId}/steps`, data)
  return response.data
}

export async function deletePromptStep(
  productId: string,
  chainId: string,
  stepId: string
): Promise<void> {
  await adminApi.delete(`/products/${productId}/prompt-chains/${chainId}/steps/${stepId}`)
}

export async function publishPromptChain(
  productId: string,
  chainId: string
): Promise<PromptChainVersion> {
  const response = await adminApi.post(`/products/${productId}/prompt-chains/${chainId}/publish`)
  return response.data
}

export async function deletePromptChain(
  productId: string,
  chainId: string
): Promise<void> {
  await adminApi.delete(`/products/${productId}/prompt-chains/${chainId}`)
}

// ============ Categories ============

export interface CreateCategoryRequest {
  slug: string
  name: I18nField
  description?: I18nField
  sort_order?: number
  is_active?: boolean
}

export interface UpdateCategoryRequest {
  slug?: string
  name?: I18nField
  description?: I18nField
  sort_order?: number
  is_active?: boolean
}

export async function getCategories(params: { page?: number; page_size?: number; is_active?: boolean; search?: string } = {}): Promise<PaginatedResponse<CategoryItem>> {
  const response = await adminApi.get('/categories', { params })
  return response.data
}

export async function getAllCategories(): Promise<CategoryItem[]> {
  const response = await adminApi.get('/categories/all')
  return response.data
}

export async function getCategory(categoryId: string): Promise<CategoryItem> {
  const response = await adminApi.get(`/categories/${categoryId}`)
  return response.data
}

export async function createCategory(data: CreateCategoryRequest): Promise<CategoryItem> {
  const response = await adminApi.post('/categories', data)
  return response.data
}

export async function updateCategory(categoryId: string, data: UpdateCategoryRequest): Promise<CategoryItem> {
  const response = await adminApi.patch(`/categories/${categoryId}`, data)
  return response.data
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await adminApi.delete(`/categories/${categoryId}`)
}

// ───────────────────────────────────────────────────────────
// Book Font Upload (presigned S3)
// ───────────────────────────────────────────────────────────
export interface BookFontUploadInitiateRequest {
  filename: string
  content_type: string
  file_size_bytes: number
}

export interface BookFontUploadInitiateResponse {
  upload_url: string
  upload_fields: Record<string, string>
  font_url: string
  s3_key: string
  expires_in_seconds: number
}

/** Get a presigned S3 POST URL for uploading a book font file. */
export async function requestBookFontUploadUrl(
  productId: string,
  data: BookFontUploadInitiateRequest
): Promise<BookFontUploadInitiateResponse> {
  const response = await adminApi.post(
    `/products/${productId}/book-fonts/upload-url`,
    data
  )
  return response.data
}

/** Upload a font file to S3 using a presigned POST. Resolves to the public URL. */
export async function uploadBookFontToS3(
  presigned: BookFontUploadInitiateResponse,
  file: File
): Promise<string> {
  const formData = new FormData()
  for (const [key, value] of Object.entries(presigned.upload_fields)) {
    formData.append(key, value)
  }
  formData.append('file', file)

  const res = await fetch(presigned.upload_url, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    throw new Error(`S3 upload failed: ${res.status} ${res.statusText}`)
  }
  return presigned.font_url
}

/** End-to-end helper: request URL + upload + return final font URL. */
export async function uploadBookFont(productId: string, file: File): Promise<string> {
  const presigned = await requestBookFontUploadUrl(productId, {
    filename: file.name,
    content_type: file.type || 'application/octet-stream',
    file_size_bytes: file.size,
  })
  return uploadBookFontToS3(presigned, file)
}

// ───────────────────────────────────────────────────────────
// Product Email Attachments
// ───────────────────────────────────────────────────────────

export interface EmailAttachmentUploadRequest {
  filename: string
  content_type: string
  file_size_bytes: number
}

export interface EmailAttachmentUploadResponse {
  upload_url: string
  upload_fields: Record<string, string>
  s3_key: string
  s3_bucket: string
  filename: string
  content_type: string
  expires_in_seconds: number
}

export interface CoverPdfUploadResponse {
  upload_id: string
  upload_url: string
  upload_fields: Record<string, string>
  s3_key: string
  expires_in_seconds: number
}

/** Get a presigned S3 POST URL for uploading a cover PDF for a product config. */
export async function initiateCoverPdfUpload(
  productId: string,
  configId: string,
  filename: string,
  fileSizeBytes: number,
): Promise<CoverPdfUploadResponse> {
  const response = await adminApi.post(
    `/products/${productId}/configs/${configId}/cover-pdf/upload-url`,
    { filename, file_size_bytes: fileSizeBytes },
  )
  return response.data
}

/** Get a presigned S3 POST URL for uploading a static product email attachment. */
export async function requestEmailAttachmentUploadUrl(
  productId: string,
  configId: string,
  data: EmailAttachmentUploadRequest
): Promise<EmailAttachmentUploadResponse> {
  const response = await adminApi.post(
    `/products/${productId}/configs/${configId}/email-attachments/upload-url`,
    data
  )
  return response.data
}

/** Upload the file to S3 using the presigned POST fields. */
async function uploadEmailAttachmentToS3(
  presigned: EmailAttachmentUploadResponse,
  file: File
): Promise<void> {
  const formData = new FormData()
  for (const [key, value] of Object.entries(presigned.upload_fields)) {
    formData.append(key, value)
  }
  formData.append('file', file)
  const res = await fetch(presigned.upload_url, { method: 'POST', body: formData })
  if (!res.ok) throw new Error(`S3 upload failed: ${res.status} ${res.statusText}`)
}

/** Register an uploaded file as a product email attachment. */
export async function addEmailAttachment(
  productId: string,
  configId: string,
  attachment: ProductEmailAttachment
): Promise<ProductAnalysisConfig> {
  const response = await adminApi.post(
    `/products/${productId}/configs/${configId}/email-attachments`,
    attachment
  )
  return response.data
}

/** Remove a product email attachment by S3 key. */
export async function removeEmailAttachment(
  productId: string,
  configId: string,
  s3Key: string
): Promise<ProductAnalysisConfig> {
  const response = await adminApi.delete(
    `/products/${productId}/configs/${configId}/email-attachments`,
    { params: { s3_key: s3Key } }
  )
  return response.data
}

/** End-to-end: request URL, upload to S3, then register in the config. */
export async function uploadEmailAttachment(
  productId: string,
  configId: string,
  file: File
): Promise<ProductAnalysisConfig> {
  const presigned = await requestEmailAttachmentUploadUrl(productId, configId, {
    filename: file.name,
    content_type: file.type || 'application/octet-stream',
    file_size_bytes: file.size,
  })
  await uploadEmailAttachmentToS3(presigned, file)
  return addEmailAttachment(productId, configId, {
    s3_key: presigned.s3_key,
    s3_bucket: presigned.s3_bucket,
    filename: presigned.filename,
    content_type: presigned.content_type,
  })
}
