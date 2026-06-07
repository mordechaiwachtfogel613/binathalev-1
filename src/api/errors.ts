/**
 * Client-side error normalisation.
 *
 * Every API error — regardless of source (Axios, network, server 4xx/5xx) —
 * is normalised into an `ApiError` instance so components and hooks have a
 * single, typed interface to work with.
 *
 * Usage:
 *   import { parseApiError } from '@/api/errors'
 *   catch (err) {
 *     const apiError = parseApiError(err)
 *     showToast(apiError.userMessageKey, 'error')
 *   }
 */

import type { ApiErrorResponse, ErrorCode } from '@shared/contracts/errors'

export class ApiError extends Error {
  /** Machine-readable code from the server (or 'INTERNAL_SERVER_ERROR' as fallback). */
  readonly code: ErrorCode
  /** i18n key to look up in errors.json (e.g. "errors.NOT_FOUND_ORDER"). */
  readonly messageKey: string
  /** HTTP status code (0 = network error, no response). */
  readonly status: number
  /** Correlation ID from the server response. */
  readonly requestId: string
  /** Raw details payload (debug only). */
  readonly details: Record<string, unknown> | undefined

  constructor(
    code: ErrorCode,
    messageKey: string,
    status: number,
    requestId = '',
    details?: Record<string, unknown>,
  ) {
    super(messageKey)
    this.name = 'ApiError'
    this.code = code
    this.messageKey = messageKey
    this.status = status
    this.requestId = requestId
    this.details = details
  }
}

/**
 * Normalise anything thrown (Axios error, plain Error, unknown) into an `ApiError`.
 * Never throws — always returns a valid `ApiError`.
 */
export function parseApiError(err: unknown): ApiError {
  // Axios error with a server response
  if (isAxiosError(err)) {
    const response = err.response
    if (response) {
      const data = response.data as Partial<ApiErrorResponse>
      const code = (data?.code ?? 'INTERNAL_SERVER_ERROR') as ErrorCode
      const messageKey = data?.message_key ?? `errors.${code}`
      return new ApiError(
        code,
        messageKey,
        response.status,
        data?.request_id ?? '',
        data?.details,
      )
    }
    // Network / timeout error — no response
    return new ApiError(
      'INTERNAL_SERVER_ERROR' as ErrorCode,
      'errors.NETWORK_ERROR',
      0,
    )
  }

  // Already an ApiError
  if (err instanceof ApiError) return err

  // Generic Error
  if (err instanceof Error) {
    return new ApiError(
      'INTERNAL_SERVER_ERROR' as ErrorCode,
      'errors.INTERNAL_SERVER_ERROR',
      0,
    )
  }

  return new ApiError(
    'INTERNAL_SERVER_ERROR' as ErrorCode,
    'errors.INTERNAL_SERVER_ERROR',
    0,
  )
}

// Minimal duck-type check for AxiosError (avoids importing axios types here)
function isAxiosError(err: unknown): err is {
  response?: { data: unknown; status: number }
  message: string
} {
  return (
    typeof err === 'object' &&
    err !== null &&
    'isAxiosError' in err &&
    (err as Record<string, unknown>).isAxiosError === true
  )
}
