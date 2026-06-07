import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Hub } from 'aws-amplify/utils'
import { getCurrentUser, fetchAuthSession } from '@aws-amplify/auth'
import { useAuth } from '@/contexts/AuthContext'
import api from '@/api/client'
import { getApiBaseUrl } from '@/api/url'
import { PENDING_ORDER_CLAIM_KEY } from '@/pages/LandingSuccessPage'

/**
 * OAuth callback page - handles redirect after Google/social sign-in
 * Uses Amplify Hub to properly wait for the OAuth code exchange to complete,
 * with retry logic as a fallback.
 */
const OAUTH_REDIRECT_KEY = 'binat-halev-oauth-redirect'

export default function AuthCallbackPage() {
  const navigate = useNavigate()
  const { t } = useTranslation(['auth'])
  const { refreshUser } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<string | null>(null)
  const handledRef = useRef(false)
  const navigatedRef = useRef(false)

  /**
   * If the user just purchased via a landing page, claim that order for the current account
   * and return the video-flow URL so the caller can redirect directly to diagnosis start.
   */
  const claimPendingOrder = async (): Promise<string | null> => {
    const pendingOrderId = sessionStorage.getItem(PENDING_ORDER_CLAIM_KEY)
    if (!pendingOrderId) return null
    sessionStorage.removeItem(PENDING_ORDER_CLAIM_KEY)
    try {
      const resp = await api.post<{ message: string; order_id: string; product_id: string | null }>(
        '/auth/claim-provisional-order',
        { order_id: pendingOrderId },
      )
      await refreshUser()
      const { order_id, product_id } = resp.data
      return product_id
        ? `/video?product_id=${product_id}&order_id=${order_id}`
        : `/video?order_id=${order_id}`
    } catch (err) {
      console.warn('[AuthCallback] Failed to claim provisional order:', err)
      return null
    }
  }

  /** Navigate to the saved redirect path, or a role-based default */
  const navigateToSavedOrDefault = () => {
    // Prevent double navigation from race condition between Hub listener and fallback polling
    if (navigatedRef.current) {
      return
    }
    navigatedRef.current = true

    const savedRedirect = sessionStorage.getItem(OAUTH_REDIRECT_KEY)
    sessionStorage.removeItem(OAUTH_REDIRECT_KEY)
    if (savedRedirect) {
      navigate(savedRedirect, { replace: true })
    } else {
      navigate('/products', { replace: true })
    }
  }

  useEffect(() => {
    // Prevent double handling in strict mode
    if (handledRef.current) return
    handledRef.current = true

    const tryRefreshUser = async (attempt = 1): Promise<void> => {
      const maxAttempts = 5
      const delayMs = 1000 * attempt // progressive backoff: 1s, 2s, 3s...

      try {
        // First check if Amplify has a valid session
        await getCurrentUser()

        const session = await fetchAuthSession()
        const token = session.tokens?.idToken?.toString()

        if (!token) {
          throw new Error('No ID token in session')
        }

        // Try to call the API directly to get a better error message
        const apiUrl = getApiBaseUrl()
        const meResponse = await fetch(`${apiUrl}/api/v1/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
        
        if (!meResponse.ok) {
          const errorData = await meResponse.json().catch(() => ({ detail: meResponse.statusText }))
          throw new Error(`Server auth failed (${meResponse.status}): ${errorData.detail || JSON.stringify(errorData)}`)
        }
        
        await refreshUser()
        const claimPath = await claimPendingOrder()
        if (claimPath) {
          navigatedRef.current = true
          navigate(claimPath, { replace: true })
        } else {
          navigateToSavedOrDefault()
        }
      } catch (err: unknown) {
        console.warn(`[AuthCallback] Attempt ${attempt}/${maxAttempts} failed:`, err)
        setDebugInfo((err instanceof Error ? err.message : null) || String(err))
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, delayMs))
          return tryRefreshUser(attempt + 1)
        }
        throw err
      }
    }

    const handleCallback = async () => {
      try {
        // Listen for Amplify Hub auth events
        const hubListenerCancel = Hub.listen('auth', async ({ payload }) => {
          if (payload.event === 'signInWithRedirect') {
            hubListenerCancel()
            try {
              await refreshUser()
              const claimPath = await claimPendingOrder()
              if (claimPath) {
                navigatedRef.current = true
                navigate(claimPath, { replace: true })
              } else {
                navigateToSavedOrDefault()
              }
            } catch (err) {
              setError(t('auth:callback.loginError'))
              setTimeout(() => navigate('/login'), 3000)
            }
          }

          if (payload.event === 'signInWithRedirect_failure') {
            hubListenerCancel()
            setError(t('auth:callback.googleError'))
            setTimeout(() => navigate('/login'), 3000)
          }
        })

        // Fallback: also try polling in case the Hub event already fired before we started listening
        // (this can happen if Amplify processed the code before React mounted this component)
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        // If Hub didn't handle it yet, try manually
        try {
          const currentUser = await getCurrentUser()
          if (currentUser) {
            hubListenerCancel()
            await refreshUser()
            const claimPath = await claimPendingOrder()
            if (claimPath) {
              navigatedRef.current = true
              navigate(claimPath, { replace: true })
            } else {
              navigateToSavedOrDefault()
            }
            return
          }
        } catch {
          // Session not ready yet — Hub listener will handle it, or we retry
        }

        // Final fallback: retry with backoff
        await tryRefreshUser()
        
      } catch (err: unknown) {
        setError(t('auth:callback.loginError'))
        setDebugInfo((err instanceof Error ? err.message : null) || String(err))
        setTimeout(() => navigate('/login'), 8000)
      }
    }

    handleCallback()
  }, [navigate, refreshUser])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full text-center">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-red-800 mb-2">{t('auth:callback.error')}</h2>
            <p className="text-red-600">{error}</p>
            {debugInfo && (
              <pre className="mt-3 p-3 bg-red-100 text-xs text-red-900 text-left rounded overflow-auto max-h-40 whitespace-pre-wrap">
                {debugInfo}
              </pre>
            )}
            <p className="text-sm text-gray-600 mt-2">{t('auth:callback.redirecting')}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="flex justify-center mb-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('auth:callback.connecting')}</h2>
          <p className="text-gray-600">{t('auth:callback.processing')}</p>
        </div>
      </div>
    </div>
  )
}
