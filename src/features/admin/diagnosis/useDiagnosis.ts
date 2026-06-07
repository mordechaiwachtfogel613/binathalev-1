/**
 * React Query hooks for Diagnosis Management
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  getDiagnosisRuns,
  getDiagnosisRun,
  getDiagnosisStats,
  retryDiagnosisRun,
  deleteDiagnosisRun,
  getDiagnosisRetryLog,
  DiagnosisFilterParams,
} from '@/api/admin/diagnosis'

export function useDiagnosisRuns(params: DiagnosisFilterParams = {}) {
  return useQuery({
    queryKey: ['admin-diagnosis-runs', params],
    queryFn: () => getDiagnosisRuns(params),
  })
}

export function useDiagnosisRun(runId: string) {
  return useQuery({
    queryKey: ['admin-diagnosis-run', runId],
    queryFn: () => getDiagnosisRun(runId),
    enabled: !!runId,
  })
}

export function useDiagnosisStats() {
  return useQuery({
    queryKey: ['admin-diagnosis-stats'],
    queryFn: getDiagnosisStats,
  })
}

export function useRetryDiagnosisRun() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: retryDiagnosisRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-diagnosis-runs'] })
      queryClient.invalidateQueries({ queryKey: ['admin-diagnosis-run'] })
      queryClient.invalidateQueries({ queryKey: ['admin-diagnosis-stats'] })
    },
  })
}

export function useDiagnosisRetryLog(runId: string) {
  return useQuery({
    queryKey: ['admin-diagnosis-retry-log', runId],
    queryFn: () => getDiagnosisRetryLog(runId),
    enabled: !!runId,
  })
}

export function useDeleteDiagnosisRun() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteDiagnosisRun,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-diagnosis-runs'] })
      queryClient.invalidateQueries({ queryKey: ['admin-diagnosis-stats'] })
    },
  })
}

// Filter hook
export function useDiagnosisFilters() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<DiagnosisFilterParams>({
    page: 1,
    page_size: 25,
  })

  // Initialize from URL params
  useEffect(() => {
    const userIdParam = searchParams.get('user_id');
    if (userIdParam) {
      setFilters(prev => ({
        ...prev,
        user_id: userIdParam,
      }));
    }
  }, [searchParams]);

  const updateFilter = (key: keyof DiagnosisFilterParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      // Reset to page 1 when changing filters (except page itself)
      ...(key !== 'page' && key !== 'page_size' ? { page: 1 } : {}),
    }))
  }

  const resetFilters = () => {
    setFilters({
      page: 1,
      page_size: 25,
    })
  }

  return { filters, updateFilter, resetFilters, setFilters }
}
