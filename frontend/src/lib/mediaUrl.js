import { getApiOrigin } from './apiBase'

/**
 * Resolve CMS/media paths for <img src>.
 * Cloudinary and other absolute URLs are returned as-is.
 * Legacy uploaded files are served from the API host under /uploads/...
 */
export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  if (path.startsWith('/uploads/')) {
    return `${getApiOrigin()}${path}`
  }
  return path
}
