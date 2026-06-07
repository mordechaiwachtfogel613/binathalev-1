import { fetchAuthSession } from '@aws-amplify/auth'

const AUTH_TOKEN_KEY = 'auth_token'
const LEGACY_DEV_TOKEN_KEY = 'dev_token'

const COGNITO_CONFIGURED = !!(
  import.meta.env.VITE_COGNITO_USER_POOL_ID &&
  import.meta.env.VITE_COGNITO_CLIENT_ID &&
  import.meta.env.VITE_COGNITO_USER_POOL_ID !== 'your-pool-id'
)

let sessionRefreshPromise: Promise<string | null> | null = null

export function isCognitoConfigured(): boolean {
  return COGNITO_CONFIGURED
}

export function getStoredAuthToken(): string | null {
  const sessionToken = sessionStorage.getItem(AUTH_TOKEN_KEY)
  if (sessionToken) {
    return sessionToken
  }

  const legacyToken =
    localStorage.getItem(AUTH_TOKEN_KEY) || localStorage.getItem(LEGACY_DEV_TOKEN_KEY)

  if (legacyToken) {
    sessionStorage.setItem(AUTH_TOKEN_KEY, legacyToken)
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(LEGACY_DEV_TOKEN_KEY)
  }

  return legacyToken
}

export function setStoredAuthToken(token: string): void {
  sessionStorage.setItem(AUTH_TOKEN_KEY, token)
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(LEGACY_DEV_TOKEN_KEY)
}

export function clearStoredAuthToken(): void {
  sessionStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(LEGACY_DEV_TOKEN_KEY)
}

export async function getAuthToken(): Promise<string | null> {
  const token = getStoredAuthToken()
  if (token) {
    return token
  }

  if (!COGNITO_CONFIGURED) {
    return null
  }

  if (!sessionRefreshPromise) {
    sessionRefreshPromise = fetchAuthSession()
      .then((session) => {
        const refreshedToken = session.tokens?.idToken?.toString() || null
        if (refreshedToken) {
          setStoredAuthToken(refreshedToken)
        }
        return refreshedToken
      })
      .catch(() => null)
      .finally(() => {
        sessionRefreshPromise = null
      })
  }

  return sessionRefreshPromise
}
