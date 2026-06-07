import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getUsers, getUser, updateUser, deleteUser, getUserStats, syncCognitoNames, UserFilterParams } from '@/api/admin/users'
import { useState } from 'react'

export function useUsers(params: UserFilterParams = {}) {
  return useQuery({
    queryKey: ['admin-users', params],
    queryFn: () => getUsers(params),
  })
}

export function useUser(userId: string) {
  return useQuery({
    queryKey: ['admin-user', userId],
    queryFn: () => getUser(userId),
    enabled: !!userId,
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ userId, data }: { userId: string; data: any }) => 
      updateUser(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-user'] })
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (userId: string) => deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
  })
}

export function useUserStats() {
  return useQuery({
    queryKey: ['admin-user-stats'],
    queryFn: getUserStats,
  })
}

export function useSyncCognitoNames() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: syncCognitoNames,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-user'] })
    },
  })
}

export function useUserFilters() {
  const [filters, setFilters] = useState<UserFilterParams>({
    page: 1,
    page_size: 25,
  })

  // TODO: type this
  const updateFilter = (key: keyof UserFilterParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to first page when filter changes
    }))
  }

  const resetFilters = () => {
    setFilters({
      page: 1,
      page_size: 25,
    })
  }

  return {
    filters,
    setFilters,
    updateFilter,
    resetFilters,
  }
}
