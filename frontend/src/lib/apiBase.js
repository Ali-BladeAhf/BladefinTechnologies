/**
 * Resolve the CMS/public API base URL.
 * When the page is opened via a LAN IP (e.g. http://192.168.x.x:3000) but the
 * env still points at localhost, rewrite the host so npm (5000) and Docker
 * (5100) both work from another device or via the machine IP.
 */
export function getConfiguredApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:5000/api'
  )
}

function isLoopbackHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

export function getApiBaseUrl() {
  const configured = getConfiguredApiBaseUrl()

  if (typeof window === 'undefined') return configured

  try {
    const url = new URL(configured)
    const pageHost = window.location.hostname
    if (isLoopbackHost(url.hostname) && !isLoopbackHost(pageHost)) {
      url.hostname = pageHost
    }
    return url.toString().replace(/\/$/, '')
  } catch {
    return configured
  }
}

/** API origin without trailing /api — used for /uploads/... media URLs. */
export function getApiOrigin() {
  return getApiBaseUrl().replace(/\/api\/?$/, '')
}
