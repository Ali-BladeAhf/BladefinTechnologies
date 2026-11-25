import axios from 'axios'

/**
 * CMS dashboard HTTP client — sends CMS API key + optional bearer token.
 */
const cmsAxios = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
})

cmsAxios.interceptors.request.use((config) => {
  const cmsKey = process.env.NEXT_PUBLIC_CMS_API_KEY
  if (cmsKey) {
    config.headers['X-CMS-Key'] = cmsKey
  }

  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('bladefin_cms_token')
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
