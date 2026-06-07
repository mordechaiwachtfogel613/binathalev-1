import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getDiagnosis } from '@/api/diagnosis'
import type { DiagnosisRun } from '@/api/diagnosis'
import { getApiBaseUrl, toWebSocketBaseUrl } from '@/api/url'
import { getAuthToken } from '@/app/authToken'

interface UseDiagnosisPollingOptions {
  diagnosisId: string
  enabled?: boolean
  onComplete?: () => void
  onError?: () => void
}

interface UseDiagnosisPollingResult {
  diagnosis: DiagnosisRun | undefined
  isLoading: boolean
  error: Error | null
  isProcessing: boolean
  isCompleted: boolean
  isFailed: boolean
  isTimeout: boolean
  useFallbackPolling: boolean
  currentStep: string | undefined
  progress: number | undefined
  retryConnection: () => void
}

const MAX_RECONNECT_ATTEMPTS = 5
const RETRY_DELAYS = [1000, 2000, 5000, 10000, 30000] // Exponential backoff
const PROCESSING_TIMEOUT_MS = 10 * 60 * 1000 // 10 minutes
const FALLBACK_POLLING_INTERVAL_MS = 5000 // 5 seconds (fallback only — WebSocket is primary)

function maxOptionalNumber(current: number | undefined, incoming: number | undefined): number | undefined {
  if (current === undefined) return incoming
  if (incoming === undefined) return current
  return Math.max(current, incoming)
}

function mergeDiagnosisProgress(
  current: DiagnosisRun | undefined,
  incoming: DiagnosisRun
): DiagnosisRun {
  if (!current) return incoming

  if (
    (current.status === 'completed' || current.status === 'failed') &&
    incoming.status !== current.status
  ) {
    return current
  }

  return {
    ...current,
    ...incoming,
    progress: maxOptionalNumber(current.progress, incoming.progress),
    completed_prompts: maxOptionalNumber(current.completed_prompts, incoming.completed_prompts),
    total_prompts: maxOptionalNumber(current.total_prompts, incoming.total_prompts),
    current_prompt_step_no: maxOptionalNumber(
      current.current_prompt_step_no ?? undefined,
      incoming.current_prompt_step_no ?? undefined
    ) ?? null,
  }
}

/**
 * Hook to poll diagnosis status until completion with WebSocket + fallback
 */
export function useDiagnosisPolling({
  diagnosisId,
  enabled = true,
  onComplete,
  onError,
}: UseDiagnosisPollingOptions): UseDiagnosisPollingResult {
  const queryClient = useQueryClient()
  const socketRef = useRef<WebSocket | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const reconnectTimeoutRef = useRef<number | null>(null)
  const processingStartTimeRef = useRef<number | null>(null)
  const cancelledRef = useRef(false) // M-04: set true when WS delivers terminal result
  const mountedRef = useRef(true)   // M-14: set false on unmount
  const [useFallbackPolling, setUseFallbackPolling] = useState(false)
  const [isTimeout, setIsTimeout] = useState(false)
  const fallbackIntervalRef = useRef<number | null>(null)

  // M-14: mark unmounted so onclose never reconnects after cleanup
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Use refs for callbacks to avoid reconnecting on render if they change
  const onCompleteRef = useRef(onComplete)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onCompleteRef.current = onComplete
    onErrorRef.current = onError
  }, [onComplete, onError])

  const { data: diagnosis, isLoading, error, refetch } = useQuery({
    queryKey: ['diagnosis', diagnosisId],
    queryFn: async () => {
      const incoming = await getDiagnosis(diagnosisId)
      const current = queryClient.getQueryData<DiagnosisRun>(['diagnosis', diagnosisId])
      return mergeDiagnosisProgress(current, incoming)
    },
    enabled: enabled && !!diagnosisId,
    staleTime: Infinity,
  })

  // Track processing start time for timeout detection
  useEffect(() => {
    if (diagnosis?.status === 'processing' || diagnosis?.status === 'queued') {
      if (!processingStartTimeRef.current) {
        processingStartTimeRef.current = Date.now()
      }

      // Check for timeout
      const elapsed = Date.now() - processingStartTimeRef.current
      if (elapsed > PROCESSING_TIMEOUT_MS && !isTimeout) {
        console.warn(`Processing timeout after ${elapsed}ms`)
        setIsTimeout(true)
        onErrorRef.current?.()
      }
    } else if (diagnosis?.status === 'completed' || diagnosis?.status === 'failed') {
      processingStartTimeRef.current = null
      setIsTimeout(false)
    }
  }, [diagnosis?.status, isTimeout])

  // Fallback HTTP polling when WebSocket fails completely
  useEffect(() => {
    if (!useFallbackPolling || !enabled || !diagnosisId) return

    const pollInterval = setInterval(() => {
      refetch()
    }, FALLBACK_POLLING_INTERVAL_MS)

    fallbackIntervalRef.current = pollInterval

    return () => {
      clearInterval(pollInterval)
    }
  }, [useFallbackPolling, enabled, diagnosisId, refetch])

  // WebSocket connection with reconnection logic
  useEffect(() => {
    if (!enabled || !diagnosisId || useFallbackPolling) return

    const apiUrl = getApiBaseUrl()
    if (!apiUrl) return

    // M-04: reset for this connection session
    cancelledRef.current = false

    const connectWebSocket = async () => {
      // Construct WS URL (replaces http with ws, https with wss)
      const wsUrl = `${toWebSocketBaseUrl(apiUrl)}/ws/status/${diagnosisId}`
      const token = await getAuthToken()

      if (!mountedRef.current || cancelledRef.current) {
        return
      }

      const socket = token ? new WebSocket(wsUrl, ['bearer', token]) : new WebSocket(wsUrl)
      socketRef.current = socket

      socket.onopen = () => {
        reconnectAttemptsRef.current = 0 // Reset counter on successful connection
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)

          // Skip keepalive pingction confirmations
          if (data.type === 'ping' || data.type === 'connected') {
            return
          }

          // Handle initial status sync
          if (data.type === 'initial_status' && data.diagnosis) {
            queryClient.setQueryData<DiagnosisRun>(['diagnosis', diagnosisId], (oldData: DiagnosisRun | undefined) => (
              mergeDiagnosisProgress(oldData, data.diagnosis)
            ))
            return
          }

          if (data.error) {
            console.warn('WS error payload:', data.error)
            return
          }
          
          // Update query data with new status/info from status updates
          if (data.status) {
            queryClient.setQueryData<DiagnosisRun>(['diagnosis', diagnosisId], (oldData: DiagnosisRun | undefined) => {
              const updatedFields = {
                ...(data.result ?? {}),
                status: data.status,
                ...(data.status === 'failed' && data.result?.error
                  ? { failure_reason: data.result.error }
                  : {}),
              } as DiagnosisRun
              return mergeDiagnosisProgress(oldData, updatedFields)
            })

            if (data.status === 'completed') {
              // M-04: mark terminal so onclose won't reconnect
              cancelledRef.current = true
              if (reconnectTimeoutRef.current !== null) {
                clearTimeout(reconnectTimeoutRef.current)
                reconnectTimeoutRef.current = null
              }
              onCompleteRef.current?.()
            } else if (data.status === 'failed') {
              // M-04: mark terminal so onclose won't reconnect
              cancelledRef.current = true
              if (reconnectTimeoutRef.current !== null) {
                clearTimeout(reconnectTimeoutRef.current)
                reconnectTimeoutRef.current = null
              }
              onErrorRef.current?.()
            }
          }
        } catch {
          // Malformed WS message — discard
        }
      }

      socket.onerror = (_evt) => {
        // WebSocket error — onclose will trigger reconnect logic
      }

      socket.onclose = (_event) => {
        // M-14: component unmounted — do not reconnect or trigger state updates
        if (!mountedRef.current) return
        // M-04: WS already delivered a terminal result — do not reconnect
        if (cancelledRef.current) return

        // Refetch to sync with server state
        refetch()

        // Attempt reconnection with exponential backoff
        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          const delay = RETRY_DELAYS[reconnectAttemptsRef.current] || RETRY_DELAYS[RETRY_DELAYS.length - 1]

          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current++
            void connectWebSocket()
          }, delay)
        } else {
          console.warn('⚠️ Max reconnection attempts reached. Falling back to HTTP polling.')
          setUseFallbackPolling(true)
        }
      }
    }

    // Initial connection
    void connectWebSocket()

    return () => {
      if (socketRef.current) {
        socketRef.current.close()
        socketRef.current = null
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
      reconnectAttemptsRef.current = 0
    }
  }, [diagnosisId, enabled, queryClient, refetch, useFallbackPolling])

  return {
    diagnosis,
    isLoading,
    error,
    isProcessing: diagnosis?.status === 'processing' || diagnosis?.status === 'queued',
    isCompleted: diagnosis?.status === 'completed',
    isFailed: diagnosis?.status === 'failed',
    isTimeout,
    useFallbackPolling,
    currentStep: diagnosis?.current_step,
    progress: diagnosis?.progress,
    retryConnection: () => {
      reconnectAttemptsRef.current = 0
      setUseFallbackPolling(false)
      setIsTimeout(false)
      refetch()
    },
  }
}
