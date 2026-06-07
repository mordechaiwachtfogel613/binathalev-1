import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { Amplify } from 'aws-amplify'
import {
  signIn,
  signUp,
  signOut,
  fetchAuthSession,
  signInWithRedirect,
  confirmSignUp as amplifyConfirmSignUp,
  resendSignUpCode,
} from '@aws-amplify/auth'

import { amplifyConfig } from '@/app/amplify-config'
import { clearStoredAuthToken, isCognitoConfigured, setStoredAuthToken } from '@/app/authToken'
import { getRequiredApiBaseUrl } from '@/api/url'
import i18n from '@/i18n'
import type { UserProfile } from '../../../shared/contracts/api'

Amplify.configure(amplifyConfig)

type AuthMode = 'cognito' | 'dev'

interface AuthContextType {
  user: UserProfile | null
  loading: boolean
  isLoading: boolean
  error: string | null
  authMode: AuthMode
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<any> // TODO: type this
  logout: () => Promise<void>
  signOut: () => Promise<void>
  loginWithGoogle: () => Promise<void>
  refreshUser: () => Promise<void>
  confirmSignUp: (email: string, code: string) => Promise<void>
  resendVerificationCode: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function ensureCognitoConfigured(): void {
  if (!isCognitoConfigured()) {
    throw new Error('Authentication is not configured. Missing Cognito environment variables.')
  }
}

function isUnauthenticatedError(err: unknown): boolean {
  const name = (err as { name?: string })?.name
  const message = ((err as { message?: string })?.message ?? '').toLowerCase()

  return (
    name === 'UserUnAuthenticatedException' ||
    name === 'NotAuthorizedException' ||
    message.includes('no current user') ||
    message.includes('not authenticated')
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchUserProfile = async (token: string): Promise<UserProfile> => {
    const apiUrl = getRequiredApiBaseUrl()

    const response = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      mode: 'cors',
    })

    if (!response.ok) {
      throw new Error('Failed to fetch user profile')
    }

    return response.json()
  }

  const getSessionToken = async (forceRefresh = false): Promise<string | null> => {
    const session = await fetchAuthSession({ forceRefresh })
    return session.tokens?.idToken?.toString() ?? null
  }

  const syncUserFromToken = async (token: string): Promise<UserProfile> => {
    setStoredAuthToken(token)
    scheduleProactiveRefresh(token)

    const profile = await fetchUserProfile(token)
    setUser(profile)

    return profile
  }

  /**
   * Map a Cognito/Amplify error to a translated, user-friendly message.
   * Deliberately avoids leaking whether a specific email exists (no user enumeration).
   */
  function mapAuthError(err: unknown): string {
    const name = (err as { name?: string })?.name
    const msg = ((err as { message?: string })?.message) ?? ''

    if (!navigator.onLine || msg.toLowerCase().includes('network')) {
      return i18n.t('auth:errors.networkError')
    }
    switch (name) {
      case 'UsernameExistsException':
      case 'AliasExistsException':
        return i18n.t('auth:errors.emailAlreadyExists')
      case 'InvalidPasswordException':
        return i18n.t('auth:errors.passwordRequirements')
      case 'InvalidParameterException':
        return i18n.t('auth:errors.invalidSignupData')
      case 'CodeDeliveryFailureException':
        return i18n.t('auth:errors.verificationEmailFailed')
      case 'NotAuthorizedException':
      case 'UserNotFoundException':  // treat same as wrong password — prevents enumeration
        return i18n.t('auth:errors.invalidCredentials')
      case 'LimitExceededException':
      case 'TooManyRequestsException':
        return i18n.t('auth:errors.tooManyRequests')
      case 'UserLambdaValidationException':
      case 'UserNotConfirmedException':
        // handled specially in login; fallback here
        return i18n.t('auth:errors.generic')
      default:
        return i18n.t('auth:errors.generic')
    }
  }

  /**
   * Schedule a proactive token refresh ~5 minutes before the JWT exp claim.
   * Clears any existing scheduled refresh before scheduling the new one.
   */
  function scheduleProactiveRefresh(token: string): void {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current)
      refreshTimerRef.current = null
    }
    try {
      // Decode exp from the JWT payload (no signature check needed here)
      const payload = JSON.parse(atob(token.split('.')[1]))
      const expMs = (payload.exp as number) * 1000
      const refreshInMs = expMs - Date.now() - 5 * 60 * 1000 // 5 min before expiry
      if (refreshInMs > 0) {
        refreshTimerRef.current = setTimeout(async () => {
          try {
            const session = await fetchAuthSession({ forceRefresh: true })
            const newToken = session.tokens?.idToken?.toString()
            if (newToken) {
              setStoredAuthToken(newToken)
              scheduleProactiveRefresh(newToken)
            }
          } catch {
            // Silent — the axios interceptor will handle the 401 on the next request
          }
        }, refreshInMs)
      }
    } catch {
      // Ignore malformed tokens
    }
  }

  useEffect(() => {
    void checkAuth()
    // Listen for session-expired events dispatched by the axios interceptors
    const handleExpired = () => {
      clearStoredAuthToken()
      setUser(null)
      setError(i18n.t('auth:errors.sessionExpired'))
    }
    window.addEventListener('auth:session-expired', handleExpired)
    return () => {
      window.removeEventListener('auth:session-expired', handleExpired)
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current)
    }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  const checkAuth = async () => {
    try {
      setLoading(true)
      setError(null)

      if (!isCognitoConfigured()) {
        setUser(null)
        return
      }

      const token = await getSessionToken()

      if (!token) {
        clearStoredAuthToken()
        setUser(null)
        return
      }

      try {
        await syncUserFromToken(token)
      } catch {
        // Keep the session token intact if profile hydration fails transiently.
        setStoredAuthToken(token)
        scheduleProactiveRefresh(token)
      }
    } catch (err: unknown) {
      if (isUnauthenticatedError(err)) {
        clearStoredAuthToken()
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      ensureCognitoConfigured()
      setLoading(true)
      setError(null)

      await signIn({ username: email, password })

      const session = await fetchAuthSession()
      const token = session.tokens?.idToken?.toString()

      if (token) {
        setStoredAuthToken(token)
        scheduleProactiveRefresh(token)
        const profile = await fetchUserProfile(token)
        setUser(profile)
      }
    } catch (err: unknown) {
      const e = err as { name?: string; message?: string }
      if (e.name === 'UserNotConfirmedException' || e.message?.includes('User is not confirmed')) {
        const confirmError = new Error('USER_NOT_CONFIRMED')
        ;(confirmError as unknown as Record<string, unknown>).needsConfirmation = true
        ;(confirmError as unknown as Record<string, unknown>).email = email
        throw confirmError
      }

      setError(mapAuthError(err))
      throw err
    } finally {
      setLoading(false)
    }
  }

  const register = async (email: string, password: string) => {
    try {
      ensureCognitoConfigured()
      setLoading(true)
      setError(null)

      const result = await signUp({
        username: email,
        password,
        options: {
          userAttributes: { email },
        },
      })

      if (result.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
        return result
      }

      await login(email, password)
      return result
    } catch (err: unknown) {
      setError(mapAuthError(err))
      throw err
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      setLoading(true)
      setError(null)

      clearStoredAuthToken()

      if (isCognitoConfigured()) {
        try {
          await signOut()
        } catch {
          // Ignore signout failures and clear local state anyway.
        }
      }

      setUser(null)
    } catch (err: unknown) {
      setError(i18n.t('auth:errors.logoutFailed'))
      throw err
    } finally {
      setLoading(false)
    }
  }

  const loginWithGoogle = async () => {
    try {
      ensureCognitoConfigured()
      setLoading(true)
      setError(null)

      const existingToken = await getSessionToken()
      if (existingToken) {
        try {
          await syncUserFromToken(existingToken)
        } catch {
          setStoredAuthToken(existingToken)
          scheduleProactiveRefresh(existingToken)
        }
        return
      }

      await signInWithRedirect({ provider: 'Google' })
    } catch (err: unknown) {
      setError(mapAuthError(err))
      throw err
    } finally {
      setLoading(false)
    }
  }

  const confirmSignUpHandler = async (email: string, code: string) => {
    try {
      setError(null)
      await amplifyConfirmSignUp({ username: email, confirmationCode: code })
    } catch (err: unknown) {
      const message = (err instanceof Error ? err.message : null) || i18n.t('auth:confirmFailed')
      setError(message)
      throw err
    }
  }

  const resendVerificationCode = async (email: string) => {
    try {
      setError(null)
      await resendSignUpCode({ username: email })
    } catch (err: unknown) {
      const message = (err instanceof Error ? err.message : null) || i18n.t('auth:resendFailed')
      setError(message)
      throw err
    }
  }

  const refreshUser = async () => {
    await checkAuth()
  }

  const value = {
    user,
    loading,
    isLoading: loading,
    error,
    authMode: 'cognito' as const,
    login,
    register,
    logout,
    signOut: logout,
    loginWithGoogle,
    refreshUser,
    confirmSignUp: confirmSignUpHandler,
    resendVerificationCode,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
