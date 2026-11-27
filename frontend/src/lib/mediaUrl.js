import { getApiOrigin } from './apiBase'

/**
 * Resolve CMS/media paths for <img src>.
 * Uploaded files are served from the API host under /uploads/...
 */
export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/i.test(path)) return path
  if (path.startsWith('/uploads/')) {
    return `${getApiOrigin()}${path}`
  }
  return path
}
