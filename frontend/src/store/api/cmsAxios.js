import axios from 'axios'
import {
  getCmsSessionKey,
  getCmsToken,
} from '../../cms/lib/cmsAuth'

/**
 * CMS dashboard HTTP client.
 * Prefer session key/token when present; otherwise use NEXT_PUBLIC_CMS_API_KEY
 * so the CMS works without a login screen.
 */
const cmsAxios = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
})

cmsAxios.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const sessionKey = getCmsSessionKey()
    const envKey = process.env.NEXT_PUBLIC_CMS_API_KEY
    const cmsKey = sessionKey || envKey
    if (cmsKey) {
      config.headers['X-CMS-Key'] = cmsKey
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
    const message =
      error.response?.data?.message || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

export default cmsAxios
