import env from './env.js'

function isPrivateOrLocalHost(hostname) {
  if (!hostname) return false
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true
  }
  return false
}

/**
 * Allow configured CLIENT_URL(s) plus localhost/LAN frontends so npm (3000)
 * and Docker (3100) both work when opened via machine IP.
 */
export function isAllowedCorsOrigin(origin) {
  if (!origin) return true

  const configured = [env.clientUrl, ...(env.clientUrls || [])]
    .filter(Boolean)
    .map((value) => String(value).replace(/\/$/, ''))

  const normalized = String(origin).replace(/\/$/, '')
  if (configured.includes(normalized)) return true

  try {
    const url = new URL(origin)
    if (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      isPrivateOrLocalHost(url.hostname)
    ) {
      return true
    }
    // Vercel preview deployments (*.vercel.app) — production custom domain
    // is already covered by CLIENT_URL; previews were CORS-blocked and made
    // Create Staff look stuck with no usable API response.
    if (
      url.protocol === 'https:' &&
      (url.hostname === 'vercel.app' || url.hostname.endsWith('.vercel.app'))
    ) {
      return true
    }
  } catch {
    return false
  }

  return false
}
