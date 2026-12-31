import axios from 'axios'
import { getApiBaseUrl } from '../../lib/apiBase'

const MAX_GET_RETRIES = 2

/**
 * Public site HTTP client — no CMS credentials.
 * baseURL is resolved per-request so LAN hosts work without Docker.
 */
const publicAxios = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
})

publicAxios.interceptors.request.use((config) => {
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
  return config
})

function shouldRetry(error) {
  const config = error.config
  if (!config) return false
  const method = String(config.method || 'get').toLowerCase()
  if (method !== 'get' && method !== 'head') return false
  if ((config.__retryCount || 0) >= MAX_GET_RETRIES) return false
  if (!error.response) return true
  return [502, 503, 504].includes(error.response.status)
}

publicAxios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (shouldRetry(error)) {
      const config = error.config
      config.__retryCount = (config.__retryCount || 0) + 1
      await new Promise((resolve) => {
        setTimeout(resolve, 350 * config.__retryCount)
      })
      return publicAxios(config)
    }

    const message =
      error.response?.data?.message || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default publicAxios
