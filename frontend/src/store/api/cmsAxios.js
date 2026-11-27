import axios from 'axios'
import {
  clearCmsAuth,
  getCmsSessionKey,
  getCmsToken,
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

cmsAxios.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl()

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
  (error) => {
    const status = error.response?.status
    if (status === 401 && typeof window !== 'undefined') {
      clearCmsAuth()
      if (window.location.pathname.startsWith('/cms')) {
        window.dispatchEvent(new CustomEvent('cms:auth-expired'))
      }
    }
    const message =
      error.response?.data?.message || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default cmsAxios
