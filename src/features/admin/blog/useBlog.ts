import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getBlogCategories,
  getBlogCategory,
  createBlogCategory,
  updateBlogCategory,
  deleteBlogCategory,
  getBlogPosts,
  getBlogPost,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost,
  BlogPostFilters,
  CreateBlogCategoryData,
  UpdateBlogCategoryData,
  CreateBlogPostData,
  UpdateBlogPostData,
} from '@/api/admin/blog'

// ─────────────────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────────────────

export function useBlogCategories(includeInactive = false) {
  return useQuery({
    queryKey: ['admin-blog-categories', includeInactive],
    queryFn: () => getBlogCategories(includeInactive),
  })
}

export function useBlogCategory(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin-blog-category', id],
    queryFn: () => getBlogCategory(id),
    enabled: options?.enabled !== undefined ? options.enabled : !!id,
  })
}

export function useCreateBlogCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateBlogCategoryData) => createBlogCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-categories'] })
    },
  })
}

export function useUpdateBlogCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBlogCategoryData }) =>
      updateBlogCategory(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin-blog-category'] })
    },
  })
}

export function useDeleteBlogCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteBlogCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-categories'] })
    },
  })
}

// ─────────────────────────────────────────────────────────
// POSTS
// ─────────────────────────────────────────────────────────

export function useBlogPosts(filters: BlogPostFilters = {}) {
  return useQuery({
    queryKey: ['admin-blog-posts', filters],
    queryFn: () => getBlogPosts(filters),
  })
}

export function useBlogPost(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin-blog-post', id],
    queryFn: () => getBlogPost(id),
    enabled: options?.enabled !== undefined ? options.enabled : !!id,
  })
}

export function useCreateBlogPost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateBlogPostData) => createBlogPost(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-posts'] })
    },
  })
}

export function useUpdateBlogPost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBlogPostData }) =>
      updateBlogPost(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-posts'] })
      queryClient.invalidateQueries({ queryKey: ['admin-blog-post'] })
    },
  })
}

export function useDeleteBlogPost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteBlogPost(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blog-posts'] })
    },
  })
}
