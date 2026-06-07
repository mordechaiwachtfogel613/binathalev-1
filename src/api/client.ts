/**
 * User-facing API client.
 */
import axios, { type InternalAxiosRequestConfig } from 'axios'
import { fetchAuthSession } from '@aws-amplify/auth'

import {
  clearStoredAuthToken,
  getAuthToken,
  isCognitoConfigured,
  setStoredAuthToken,
} from '@/app/authToken'
import i18n from '@/i18n'
import { getApiBaseUrl, normalizeApiBaseUrl } from '@/api/url'

const baseURL = getApiBaseUrl()

const api = axios.create({
  baseURL: `${baseURL}/api/v1`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(async (config) => {
  if (config.baseURL) {
    config.baseURL = normalizeApiBaseUrl(config.baseURL)
  }
  config.headers['Accept-Language'] = i18n.language || 'he'
  if (!config.headers['X-Guest-Token']) {
    const token = await getAuthToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Extend config type to track a single retry attempt
interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as RetryableConfig | undefined
    const status = error.response?.status

    // Attempt a silent token refresh on 401, but only once per request
    if (status === 401 && config && !config._retry && isCognitoConfigured()) {
      config._retry = true
      try {
        const session = await fetchAuthSession({ forceRefresh: true })
        const newToken = session.tokens?.idToken?.toString() ?? null
        if (newToken) {
          setStoredAuthToken(newToken)
          config.headers.Authorization = `Bearer ${newToken}`
          return api(config)
        }
      } catch {
        // Refresh failed — fall through to session expiry handling
      }
      // Could not refresh — clear stale token and signal the app
      clearStoredAuthToken()
      window.dispatchEvent(new CustomEvent('auth:session-expired'))
    }

    return Promise.reject(error)
  },
)

export default api
