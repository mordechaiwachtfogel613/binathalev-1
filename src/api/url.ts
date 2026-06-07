const LOCAL_HTTP_ORIGIN_PATTERN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/
const RAILWAY_HTTP_ORIGIN_PATTERN = /^http:\/\/[^/]+\.up\.railway\.app(?::|\/|$)/

function isSecurePage(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'https:'
}

export function normalizeApiBaseUrl(url: string): string {
  const normalizedUrl = url.trim().replace(/\/+$/, '')

  if (
    (isSecurePage() || RAILWAY_HTTP_ORIGIN_PATTERN.test(normalizedUrl)) &&
    normalizedUrl.startsWith('http://') &&
    !LOCAL_HTTP_ORIGIN_PATTERN.test(normalizedUrl)
  ) {
    return normalizedUrl.replace('http://', 'https://')
  }

  return normalizedUrl
}

export function getApiBaseUrl(): string {
  const fallbackOrigin = typeof window !== 'undefined' ? window.location.origin : ''
  return normalizeApiBaseUrl(import.meta.env.VITE_API_URL || fallbackOrigin)
}

export function getRequiredApiBaseUrl(): string {
  const apiUrl = getApiBaseUrl()
  if (!apiUrl) {
    throw new Error('VITE_API_URL environment variable is required')
  }
  return apiUrl
}

export function toWebSocketBaseUrl(url: string): string {
  const apiUrl = normalizeApiBaseUrl(url)

  if (apiUrl.startsWith('https://')) {
    return apiUrl.replace('https://', 'wss://')
  }

  if (apiUrl.startsWith('http://')) {
    return apiUrl.replace('http://', 'ws://')
  }

  return apiUrl
}