import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/api/admin/products'
import { useState } from 'react'

export function useCategories(params: { page?: number; page_size?: number; is_active?: boolean; search?: string } = {}) {
  return useQuery({
    queryKey: ['admin-categories', params],
    queryFn: () => getCategories(params),
  })
}

export function useAllCategories() {
  return useQuery({
    queryKey: ['admin-categories-all'],
    queryFn: getAllCategories,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin-categories-all'] })
    },
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    // TODO: type this
    mutationFn: ({ categoryId, data }: { categoryId: string; data: any }) =>
      updateCategory(categoryId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin-categories-all'] })
    },
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (categoryId: string) => deleteCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin-categories-all'] })
    },
  })
}

export function useCategoryFilters() {
  const [filters, setFilters] = useState<{ page?: number; page_size?: number; is_active?: boolean; search?: string }>({
    page: 1,
    page_size: 25,
  })

  // TODO: type this
  const updateFilter = (key: string, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1,
    }))
  }

  const resetFilters = () => {
    setFilters({ page: 1, page_size: 25 })
  }

  return { filters, setFilters, updateFilter, resetFilters }
}
