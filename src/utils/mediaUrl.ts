export function normalizeMediaUrl(url: string): string {
  if (window.location.protocol === 'https:' && url.startsWith('http://') && !url.startsWith('http://localhost')) {
    return url.replace('http://', 'https://')
  }

  return url
}