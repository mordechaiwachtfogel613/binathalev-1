/**
 * useErrorHandler — standardised error handling for mutations and async operations.
 *
 * Parses any thrown value into an `ApiError`, looks up the translated user-facing
 * message from the errors.json i18n namespace, and displays a toast notification.
 *
 * Usage:
 *   const { handleError } = useErrorHandler()
 *
 *   try {
 *     await someApiCall()
 *   } catch (err) {
 *     handleError(err)
 *   }
 *
 *   // Or with React Query mutations:
 *   const mutation = useMutation({ mutationFn: ..., onError: handleError })
 */

import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { parseApiError } from '@/api/errors'
import { useToast } from '@/contexts/ToastContext'

export interface UseErrorHandlerReturn {
  /**
   * Parse `err`, display a toast with the translated error message, and
   * return the normalised `ApiError` (useful if the caller wants to inspect
   * the code or requestId).
   */
  handleError: (err: unknown) => ReturnType<typeof parseApiError>
}

export function useErrorHandler(): UseErrorHandlerReturn {
  const { error: showErrorToast } = useToast()
  const { t } = useTranslation()

  const handleError = useCallback(
    (err: unknown) => {
      const apiError = parseApiError(err)

      // Look up translation: errors namespace → code key → fallback to generic
      const message = t(apiError.messageKey, {
        ns: 'errors',
        defaultValue: t('errors.INTERNAL_SERVER_ERROR', {
          ns: 'errors',
          defaultValue: 'אירעה שגיאה. אנא נסה שוב.',
        }),
      })

      showErrorToast(message)

      return apiError
    },
    [showErrorToast, t],
  )

  return { handleError }
}
