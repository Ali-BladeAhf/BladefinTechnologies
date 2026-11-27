import axios from 'axios'
import { getApiBaseUrl } from '../../lib/apiBase'

/**
 * Public site HTTP client — no CMS credentials.
 * baseURL is resolved per-request so LAN hosts work without Docker.
 */
const publicAxios = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
})

publicAxios.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl()
  return config
})

publicAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  },
)

export default publicAxios
