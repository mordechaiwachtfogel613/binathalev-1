/**
 * Public Blog API - for research section
 */
import api from './client'

export interface BlogCategoryPublic {
  id: string
  slug: string
  name: string
  description: string | null
}

export interface BlogPostListItem {
  id: string
  slug: string
  title: string
  excerpt: string | null
  featured_image_url: string | null
  author_name: string | null
  category: BlogCategoryPublic | null
  published_at: string | null
  is_featured: boolean
}

export interface BlogPostDetail {
  id: string
  slug: string
  title: string
  excerpt: string | null
  content: string
  featured_image_url: string | null
  author_name: string | null
  category: BlogCategoryPublic | null
  published_at: string | null
  is_featured: boolean
  meta_title: string | null
  meta_description: string | null
}

/**
 * Get all active blog categories
 */
export const getBlogCategories = async (): Promise<BlogCategoryPublic[]> => {
  const response = await api.get('/blog/categories')
  return response.data
}

export interface GetBlogPostsParams {
  category?: string
  featured?: boolean
  limit?: number
  offset?: number
}

/**
 * Get published blog posts
 */
export const getBlogPosts = async (params?: GetBlogPostsParams): Promise<BlogPostListItem[]> => {
  const response = await api.get('/blog/posts', { params })
  return response.data
}

/**
 * Get a single blog post by slug
 */
export const getBlogPost = async (slug: string): Promise<BlogPostDetail> => {
  const response = await api.get(`/blog/posts/${slug}`)
  return response.data
}
