/**
 * Products API
 */
import api from './client'

export interface CategoryPublic {
  id: string
  slug: string
  name: string
}

export interface ProductPrice {
  currency: string
  amount_cents: number
}

export interface ProductListItem {
  id: string
  slug: string
  title: string
  description: string | null
  price: ProductPrice | null
  categories: CategoryPublic[]
  result_layout: string
  requires_shipping: boolean
}

export interface VideoSlot {
  slot_number: number
  label: string
  instructions?: string | null
}

export interface ProductDetail {
  id: string
  slug: string
  title: string
  description: string | null
  price: ProductPrice | null
  /** ILS base price – only present when the display price is NOT in ILS (e.g. USD). */
  base_price_ils: ProductPrice | null
  categories: CategoryPublic[]
  estimated_processing_time_minutes: number | null
  features: string[]
  video_slots: VideoSlot[]
  required_video_count: number
  result_layout: string
  requires_shipping: boolean
  show_summary_cards: boolean
}

/**
 * Get all active categories
 */
export const getCategories = async (): Promise<CategoryPublic[]> => {
  const response = await api.get('/products/categories')
  return response.data
}

/**
 * Get all active products, optionally filtered by category
 */
export const getProducts = async (category?: string): Promise<ProductListItem[]> => {
  const response = await api.get('/products', {
    params: category ? { category } : undefined
  })
  return response.data
}

/**
 * Get product by ID
 */
export const getProductById = async (productId: string): Promise<ProductDetail> => {
  const response = await api.get(`/products/${productId}`)
  return response.data
}

/**
 * Get product by slug
 */
export const getProductBySlug = async (slug: string): Promise<ProductDetail> => {
  const response = await api.get(`/products/by-slug/${slug}`)
  return response.data
}
