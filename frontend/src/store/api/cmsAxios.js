import axios from 'axios'
import {
  clearCmsAuth,
  getCmsRefreshToken,
  getCmsSessionKey,
  getCmsToken,
  setCmsTokenSession,
} from '../../cms/lib/cmsAuth'
import { getApiBaseUrl } from '../../lib/apiBase'

/**
 * CMS dashboard HTTP client.
 * Sends the session JWT and/or unlock API key — no silent env-key bypass.
 */
const cmsAxios = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
})

let refreshInFlight = null

cmsAxios.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl()

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    const headers = config.headers
    if (headers && typeof headers.delete === 'function') {
      headers.delete('Content-Type')
      headers.delete('content-type')
    } else if (headers) {
      delete headers['Content-Type']
      delete headers['content-type']
    }
  }

  if (typeof window !== 'undefined') {
    const sessionKey = getCmsSessionKey()
    if (sessionKey) {
      config.headers['X-CMS-Key'] = sessionKey
    }

    const token = getCmsToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }

  return config
})

cmsAxios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status
    const originalRequest = error.config || {}
    const timedOut =
      error.code === 'ECONNABORTED' ||
      /timeout/i.test(String(error.message || ''))

    // Network / timeout errors are not auth failures — never wipe the session.
    if (status === 401 && typeof window !== 'undefined') {
      const token = getCmsToken()
      const refreshToken = getCmsRefreshToken()
      const isAuthRefreshCall = String(originalRequest.url || '').includes(
        '/auth/refresh-token',
      )

      if (
        token &&
        refreshToken &&
        !originalRequest._retry &&
        !isAuthRefreshCall
      ) {
        originalRequest._retry = true
        try {
          if (!refreshInFlight) {
            refreshInFlight = axios
              .post(`${getApiBaseUrl()}/auth/refresh-token`, {
                refreshToken,
              })
              .finally(() => {
                refreshInFlight = null
              })
          }
          const refreshRes = await refreshInFlight
          const refreshed = refreshRes?.data || {}
          const newAccess =
            refreshed?.accessToken || refreshed?.token || null
          const newRefresh = refreshed?.refreshToken || refreshToken
          const user = refreshed?.user || null
          if (!newAccess) throw new Error('Session refresh failed.')

          setCmsTokenSession(newAccess, user, newRefresh)
          originalRequest.headers = originalRequest.headers || {}
          originalRequest.headers.Authorization = `Bearer ${newAccess}`
          return cmsAxios(originalRequest)
        } catch {
          // Only hard-logout when refresh itself fails with 401.
        }
      }

      // Confirmed auth failure after refresh attempt — send user to login.
      clearCmsAuth()
      if (window.location.pathname.startsWith('/cms')) {
        window.dispatchEvent(new CustomEvent('cms:auth-expired'))
        if (window.location.pathname !== '/cms') {
          window.location.assign('/cms')
        }
      }
    }

    const message = timedOut
      ? 'The request took too long. Please try again — your session is still active.'
      : error.response?.data?.message || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default cmsAxios
